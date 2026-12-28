import { applyFilters, filterByQuery } from './collection.js';
import { items } from './data.js';
import { delay } from './delay.js';
import { NetworkError, NotFoundError, ServiceError } from './errors.js';
import { parseOptionalNumber } from './form-values.js';
import { isExercise, isReview, parseList, parseOne } from './parse.js';
import { paginate } from './paginate.js';
import { reviews } from './reviews-data.js';
export const DEFAULT_MOCK_OPTIONS = {
    minDelayMs: 300,
    maxDelayMs: 1200,
    failureRate: 0,
    random: Math.random,
};
export function readMockOptions(search) {
    const params = new URLSearchParams(search);
    const delayMs = parseOptionalNumber(params.get('delay') ?? '');
    const rate = parseOptionalNumber(params.get('failureRate') ?? '');
    const fixed = delayMs !== null && delayMs >= 0 ? delayMs : null;
    return {
        ...DEFAULT_MOCK_OPTIONS,
        minDelayMs: fixed ?? DEFAULT_MOCK_OPTIONS.minDelayMs,
        maxDelayMs: fixed ?? DEFAULT_MOCK_OPTIONS.maxDelayMs,
        failureRate: rate !== null && rate >= 0 && rate <= 1 ? rate : DEFAULT_MOCK_OPTIONS.failureRate,
    };
}
function pickDelay(options) {
    const span = options.maxDelayMs - options.minDelayMs;
    return options.minDelayMs + Math.floor(options.random() * (span + 1));
}
async function respond(body, options, signal) {
    await delay(pickDelay(options), signal);
    if (options.random() < options.failureRate) {
        throw new NetworkError();
    }
    return JSON.stringify(body);
}
export function createMockService(options = DEFAULT_MOCK_OPTIONS, data = { items, reviews }) {
    let records = structuredClone([...data.items]);
    const createId = options.createId ?? (() => crypto.randomUUID());
    function save(next) {
        options.onChange?.(next);
        records = next;
    }
    async function beforeChange(signal) {
        await respond(null, options, signal);
        signal?.throwIfAborted();
    }
    return {
        async getPage(query, signal) {
            const filtered = records.filter((item) => query.level === 'all' || item.level === query.level);
            const result = paginate(applyFilters(filtered, query), query.page);
            await respond(null, options, signal);
            return structuredClone(result);
        },
        async createItem(input, signal) {
            await beforeChange(signal);
            const item = { ...structuredClone(input), id: createId() };
            if (!isExercise(item) || records.some((row) => row.id === item.id)) {
                throw new ServiceError('Не вдалося додати вправу');
            }
            save([...records, item]);
            return structuredClone(item);
        },
        async updateItem(id, patch, signal) {
            await beforeChange(signal);
            const current = records.find((item) => item.id === id);
            if (current === undefined)
                throw new NotFoundError(id);
            const updated = { ...current, ...structuredClone(patch), id };
            if (!isExercise(updated))
                throw new ServiceError('Некоректні дані вправи');
            save(records.map((item) => item.id === id ? updated : item));
            return structuredClone(updated);
        },
        async deleteItem(id, signal) {
            await beforeChange(signal);
            const remaining = records.filter((item) => item.id !== id);
            if (remaining.length === records.length)
                throw new NotFoundError(id);
            save(remaining);
        },
        async getItems(signal) {
            return parseList(await respond(records, options, signal), isExercise);
        },
        async getItem(id, signal) {
            const found = records.find((item) => item.id === id);
            const json = await respond(found ?? null, options, signal);
            if (found === undefined) {
                throw new NotFoundError(id);
            }
            const item = parseOne(json, isExercise);
            if (item === null) {
                throw new ServiceError('Сервіс повернув некоректні дані');
            }
            return item;
        },
        async getItemsByCategory(category, signal, excludeLevel) {
            const body = records.filter((item) => item.category === category && item.level !== excludeLevel);
            return parseList(await respond(body, options, signal), isExercise);
        },
        async searchItems(query, signal) {
            return parseList(await respond(filterByQuery(records, query), options, signal), isExercise);
        },
        async getReviews(itemId, signal) {
            const body = data.reviews.filter((review) => review.itemId === itemId);
            return parseList(await respond(body, options, signal), isReview);
        },
    };
}
//# sourceMappingURL=mock-service.js.map