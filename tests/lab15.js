import { buildCatalogParams, readCatalogQuery, writeCatalogQuery } from '../src/catalog-query.js';
import { items } from '../src/data.js';
import { NotFoundError, ParseError } from '../src/errors.js';
import { mergeFormValues } from '../src/form-state.js';
import { createHttpService } from '../src/http-service.js';
import { diffItem, EDITABLE_FIELDS, isEmptyPatch } from '../src/item-diff.js';
import { createMockService, readMockOptions } from '../src/mock-service.js';
import { readNotice } from '../src/notice.js';
import { paginate } from '../src/paginate.js';
import { isExercise, parsePageResponse } from '../src/parse.js';
import { withRetries } from '../src/retry.js';
import { DEFAULT_QUERY } from '../src/types/catalog-query.js';
let passed = 0;
function check(ok, name) {
    if (!ok)
        throw new Error(`Assertion failed: ${name}`);
    console.log(`${++passed}. OK — ${name}`);
}
async function rejection(task) {
    try {
        await task;
    }
    catch (error) {
        return error;
    }
    throw new Error('Очікувалась помилка');
}
const first = items[0];
if (!first)
    throw new Error('Потрібна тестова вправа');
const { id, ...draft } = first;
const { category, description, ...rest } = draft;
const row = { id, ...rest, muscleGroup: category, technique: description };
const root = 'http://localhost:3000/';
const calls = [];
let response = Response.json({ ...row, id: 'new-1' }, { status: 201 });
const service = withRetries(createHttpService(root, async (url, init) => {
    if (init)
        calls.push(init);
    return response.clone();
}));
const signal = new AbortController().signal;
const created = await service.createItem(first, signal);
const post = calls[0];
check(post?.method === 'POST' && new Headers(post.headers).get('Content-Type') === 'application/json', 'POST із заголовком JSON');
check(typeof post?.body === 'string' && !post.body.includes('"id":') && post.body.includes('"technique":')
    && post.signal === signal && created.id === 'new-1', 'POST без id, отримання id від сервера');
response = Response.json({ ...row, reps: 20 });
const changed = await service.updateItem(id, { reps: 20 }, signal);
check(calls[1]?.method === 'PATCH' && calls[1].body === '{"reps":20}' && changed.reps === 20, 'PATCH передає лише кількість повторень');
response = new Response(null, { status: 204 });
await service.deleteItem(id, signal);
check(calls[2]?.method === 'DELETE' && calls[2].body === undefined
    && !new Headers(calls[2].headers).has('Content-Type'), 'DELETE без тіла');
response = new Response(null, { status: 404 });
check(await rejection(service.updateItem(id, { done: false })) instanceof NotFoundError, 'PATCH і 404');
check(await rejection(service.deleteItem(id)) instanceof NotFoundError, 'DELETE і 404');
response = Response.json({ id });
check(await rejection(service.createItem(draft)) instanceof ParseError, 'Перевірка відповіді POST');
check(await rejection(service.updateItem(id, { reps: 10 })) instanceof ParseError, 'Перевірка відповіді PATCH');
response = new Response(null, { status: 503 });
const before = calls.length;
await rejection(service.createItem(draft));
await rejection(service.updateItem(id, { reps: 10 }));
await rejection(service.deleteItem(id));
check(calls.length === before + 3, 'Без повтору операцій зміни після 503');
const invalid = readCatalogQuery(new URLSearchParams('category=juice&sort=random&page=-3&level=none'));
check(invalid.category === 'all' && invalid.sort === 'title-asc' && invalid.level === 'all'
    && invalid.page === 1, 'Відкидання хибних параметрів адреси');
check(writeCatalogQuery(DEFAULT_QUERY) === '', 'Початковий стан без параметрів');
const query = { query: 'присід', category: 'legs', level: 'medium', sort: 'level-asc', page: 2 };
const roundTrip = readCatalogQuery(new URLSearchParams(writeCatalogQuery(query)));
check(writeCatalogQuery(roundTrip) === writeCatalogQuery(query), 'Відновлення стану з адреси');
const params = buildCatalogParams(query);
check(params._where === JSON.stringify({ muscleGroup: { eq: 'legs' }, level: { eq: 'medium' },
    or: [{ title: { contains: 'присід' } }, { technique: { contains: 'присід' } }] }), 'Обидва фільтри й пошук в одному параметрі _where');
check(params._page === '2' && params._per_page === '6' && params._sort === 'levelOrder,title', 'Сортування за складністю та розмір сторінки');
check(buildCatalogParams(DEFAULT_QUERY)._where === undefined, 'Запит без умов');
const last = paginate([1, 2, 3], 99, 2);
check(last.page === 2 && last.data[0] === 3 && last.total === 3, 'Сторінка за межами');
const empty = paginate([], 3, 6);
check(empty.page === 1 && empty.pages === 1 && empty.data.length === 0, 'Порожній масив');
const meta = { first: 1, prev: 1, next: 3, last: 3, pages: 3, items: 18 };
const page = parsePageResponse(JSON.stringify({ ...meta, data: [first, { ...first, reps: '15' }] }), isExercise);
check(page?.page === 2 && page.total === 18 && page.data.length === 1, 'Номер за prev і відбір коректних вправ');
check(parsePageResponse('[]', isExercise) === null, 'Масив замість сторінки');
response = Response.json({ ...meta, data: [row, { ...row, reps: '15' }] });
const mapped = await service.getPage(query);
check(mapped.data.length === 1 && mapped.data[0]?.category === category, 'Перетворення полів API');
check(isEmptyPatch(diffItem(first, structuredClone(draft))), 'Однакові вкладені масиви');
check(JSON.stringify(diffItem(first, { ...draft, reps: 19 })) === '{"reps":19}', 'Різниця одного поля');
check([...EDITABLE_FIELDS].sort().join() === Object.keys(draft).sort().join(), 'Повнота EDITABLE_FIELDS');
const merged = mergeFormValues(first, {
    ...draft, image: root + 'images/squat-800.jpg', programLevels: [], imageAlt: '', fullDescription: '',
}, root);
check(isEmptyPatch(diffItem(first, merged)), 'Збереження полів, відсутніх у формі, та шляху картинки');
const mock = createMockService({ ...readMockOptions('?delay=0'), createId: () => 'test-1' });
const current = await mock.createItem(draft);
check(current.id === 'test-1' && (await mock.getItems()).length === items.length + 1, 'Створення в імітації');
await mock.updateItem(current.id, { title: 'Тест' });
check((await mock.getItem(current.id)).title === 'Тест', 'Редагування в імітації');
await mock.deleteItem(current.id);
check(await rejection(mock.getItem(current.id)) instanceof NotFoundError
    && (await mock.getItems()).length === items.length, 'Видалення в імітації');
const matches = await mock.getPage(query);
check(matches.total === 2 && matches.page === 1 && matches.data.every((x) => x.category === 'legs' && x.level === 'medium'), 'Обидва фільтри в імітації');
const controller = new AbortController();
controller.abort();
await rejection(mock.deleteItem(id, controller.signal));
check((await mock.getItem(id)).id === id, 'Скасована зміна не торкається масиву');
check(readNotice('created') === 'created' && readNotice('deleted') === 'deleted', 'Дозволені повідомлення');
check(readNotice('toString') === null && readNotice('<b>текст</b>') === null, 'Стороннє повідомлення');
console.log(`ЛР15. Успішно виконано ${passed} перевірок.`);
