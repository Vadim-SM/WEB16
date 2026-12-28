import { readDataSource } from '../src/config.js';
import { items } from '../src/data.js';
import { delay } from '../src/delay.js';
import { loadDetails } from '../src/details-loader.js';
import { forDetails } from '../src/details-state.js';
import { HttpError, NetworkError, NotFoundError, ParseError } from '../src/errors.js';
import { buildSearchParams, buildUrl, createHttpService } from '../src/http-service.js';
import { describeError, toListState } from '../src/load-state.js';
import { backoffDelay, isRetryable, retry, withRetries } from '../src/retry.js';
import { reviews } from '../src/reviews-data.js';
const base = 'http://localhost:3000/';
let passed = 0;
function check(value, label) {
    if (!value)
        throw new Error(`Assertion failed: ${label}`);
    passed += 1;
    console.log(`${passed}. OK — ${label}`);
}
async function errorOf(promise) {
    try {
        await promise;
    }
    catch (error) {
        return error;
    }
    throw new Error('Очікувалася помилка');
}
function json(data, status = 200) {
    return new Response(JSON.stringify(data), { status });
}
function fakeFetch(...answers) {
    const calls = [];
    const fetchFn = async (input, init) => {
        const url = new URL(input instanceof Request ? input.url : input);
        const reply = answers[Math.min(calls.length, answers.length - 1)];
        calls.push({ url, init });
        if (reply === undefined)
            throw new Error('Немає підготовленої відповіді');
        return reply();
    };
    return { service: createHttpService(base, fetchFn), calls };
}
const records = items.map(({ category, description, ...rest }) => ({ ...rest, muscleGroup: category, technique: description }));
const list = fakeFetch(() => json(records));
const signal = new AbortController().signal;
const result = await list.service.getItems(signal);
check(result.length === records.length && result[0]?.category === 'legs', 'Список вправ і група м’язів');
check(result[0]?.description === records[0]?.technique, 'Опис техніки');
check(list.calls[0]?.url.pathname === '/exercises', 'Маршрут каталогу');
check(list.calls[0]?.init?.signal === signal, 'Сигнал передано до fetch');
check(new Headers(list.calls[0]?.init?.headers).get('Accept') === 'application/json', 'Заголовок Accept');
const missing = fakeFetch(() => json({ error: 'Not Found' }, 404));
const e404 = await errorOf(retry(() => missing.service.getItem('x9')));
check(e404 instanceof NotFoundError && e404.id === 'x9', '404 для однієї вправи зберігає id');
check(missing.calls.length === 1, 'Запит для відсутньої вправи виконано один раз');
const collectionError = await errorOf(missing.service.getItems());
check(collectionError instanceof HttpError && collectionError.status === 404, '404 списку є HttpError');
const network = fakeFetch(() => { throw new TypeError('offline'); });
const net = await errorOf(network.service.getItems());
check(net instanceof NetworkError && net.cause instanceof TypeError, 'Збережено причину збою мережі');
const invalid = fakeFetch(() => new Response('<html>'));
const syntax = await errorOf(retry(() => invalid.service.getItems()));
check(syntax instanceof ParseError && invalid.calls.length === 1, 'Некоректний JSON без повтору');
const invalidList = fakeFetch(() => json({}), () => json([{ ...records[0], reps: '65' }]));
check(await errorOf(invalidList.service.getItems()) instanceof ParseError, 'Об’єкт замість масиву');
check(await errorOf(invalidList.service.getItems()) instanceof ParseError, 'Рядок замість числа');
const invalidOne = fakeFetch(() => json({ id: 'ex-1' }));
check(await errorOf(invalidOne.service.getItem('ex-1')) instanceof ParseError, 'Неповна вправа');
const down = fakeFetch(() => json({}, 500));
const server = await errorOf(retry(() => down.service.getItems(), { baseDelayMs: 0 }));
check(server instanceof HttpError && server.status === 500, 'Помилка HTTP 500');
check(down.calls.length === 3, 'Три спроби для постійної 500');
const unstable = fakeFetch(() => json({}, 503), () => json(records));
const recovered = await withRetries(unstable.service).getItems();
check(unstable.calls.length === 2 && recovered.length === records.length, 'Успіх після 503 з другої спроби');
check(unstable.calls[0]?.init?.signal !== unstable.calls[1]?.init?.signal, 'Окремі сигнали для спроб');
check(backoffDelay(1, 500, () => 0) === 250 && backoffDelay(1, 500, () => 1) === 500, 'Перша пауза');
check(backoffDelay(2, 500, () => 0) === 500 && backoffDelay(2, 500, () => 1) === 1000, 'Друга пауза');
check(!isRetryable(new HttpError(400, '/')), '400 без повтору');
check(isRetryable(new HttpError(429, '/')), '429 з повтором');
check(isRetryable(new DOMException('', 'TimeoutError')), 'Тайм-аут з повтором');
check(isRetryable(net) && !isRetryable(syntax), 'Політика для NetworkError та ParseError');
const abort = new DOMException('', 'AbortError');
const aborted = fakeFetch(() => { throw abort; });
check(await errorOf(retry(() => aborted.service.getItems())) === abort && aborted.calls.length === 1, 'Скасування не загортається і не повторюється');
const controller = new AbortController();
const waiting = fakeFetch(() => json({}, 503));
const paused = errorOf(retry(() => waiting.service.getItems(), { signal: controller.signal }));
await delay(10);
controller.abort();
check(await paused === controller.signal.reason && waiting.calls.length === 1, 'Скасування перериває паузу');
check(buildUrl(base, 'exercises/a b').pathname === '/exercises/a%20b', 'Пробіл в id');
const unusual = fakeFetch(() => json({ ...records[0], id: 'a b/?#' }));
await unusual.service.getItem('a b/?#');
check(unusual.calls[0]?.url.pathname === '/exercises/a%20b%2F%3F%23', 'Кодування сегмента шляху');
check(Object.keys(buildSearchParams('   ')).length === 0, 'Порожній пошук без параметрів');
const where = JSON.stringify({ or: [{ title: { contains: 'присід' } }, { technique: { contains: 'присід' } }] });
check(buildSearchParams(' ПРИСІД ')._where === where, 'Нормалізація і обидва поля пошуку');
const search = fakeFetch(() => json([]));
await search.service.searchItems(' ПРИСІД ');
check(search.calls[0]?.url.searchParams.get('_where') === where, 'Пошук передано на сервер');
await search.service.searchItems('');
check(search.calls[1]?.url.search === '', 'Без _where для порожнього рядка');
await search.service.getItemsByCategory('core');
check(search.calls[2]?.url.search === '?muscleGroup=core', 'Відбір за групою');
const details = fakeFetch(() => json(records[0]), () => json(reviews.slice(0, 3)), () => json([records[6], records[9]]));
const loaded = await loadDetails(forDetails(details.service), 'ex-1');
check(loaded.reviews?.length === 3 && details.calls[1]?.url.search === '?itemId=ex-1', 'Коментарі вправи');
check(details.calls[2]?.url.searchParams.get('level:ne') === 'beginner'
    && details.calls[2]?.url.searchParams.get('muscleGroup') === 'legs'
    && loaded.related.map((item) => item.id).join() === 'ex-7,ex-10', 'Залежний запит для присідань');
check(toListState([]).status === 'empty', 'Порожній стан');
check(toListState(result).status === 'success', 'Успішний стан');
check(!describeError(e404).canRetry && describeError(e404).message.includes('не знайдено'), 'Стан 404');
check(describeError(net).canRetry && describeError(net).message.includes('з’єднання'), 'Стан мережевої помилки');
check(!describeError(syntax).canRetry, 'Некоректна відповідь без кнопки');
check(readDataSource(new URL('http://localhost/')) === 'api', 'localhost');
check(readDataSource(new URL('http://127.0.0.1:5500/')) === 'api', '127.0.0.1');
check(readDataSource(new URL('https://example.github.io/exercises/')) === 'mock', 'Адреса GitHub Pages');
check(readDataSource(new URL('http://localhost/?source=mock')) === 'mock', 'Явний вибір mock');
check(readDataSource(new URL('https://example.github.io/?source=api')) === 'api', 'Явний вибір api');
check(readDataSource(new URL('http://localhost/?source=xyz')) === 'api', 'Хибний параметр ігнорується');
console.log(`ЛР14. Успішно виконано ${passed} перевірок.`);
