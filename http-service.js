import { buildCatalogParams, buildWhere } from './catalog-query.js';
import { DEFAULT_QUERY } from './types/catalog-query.js';
import { levels } from './data.js';
import { HttpError, isAbortError, NetworkError, NotFoundError, ParseError } from './errors.js';
import { isExercise, isRecord, isReview, parseList, parseOne, parsePageResponse } from './parse.js';
export function buildUrl(baseUrl, path, params = {}) {
    const url = new URL(path, baseUrl);
    for (const [key, value] of Object.entries(params))
        url.searchParams.set(key, value);
    return url;
}
export function buildSearchParams(query) {
    const where = buildWhere({ ...DEFAULT_QUERY, query });
    return where === null ? {} : { _where: JSON.stringify(where) };
}
export function createRequestInit(method, body, signal) {
    const headers = new Headers({ Accept: 'application/json' });
    if (method === 'GET' || method === 'DELETE')
        return { method, headers, signal };
    headers.set('Content-Type', 'application/json');
    return { method, headers, signal, body: JSON.stringify(body) };
}
export async function requestText(fetchFn, url, signal, method = 'GET', body) {
    const init = createRequestInit(method, body, signal);
    try {
        signal?.throwIfAborted();
        const response = await fetchFn(url, init);
        if (!response.ok)
            throw new HttpError(response.status, url.pathname);
        return await response.text();
    }
    catch (error) {
        signal?.throwIfAborted();
        if (isAbortError(error) || error instanceof HttpError)
            throw error;
        throw new NetworkError({ cause: error });
    }
}
function isApiExercise(value) {
    return isRecord(value)
        && isExercise({ ...value, category: value.muscleGroup, description: value.technique });
}
function toExercise({ muscleGroup, technique, levelOrder, ...rest }) {
    return { ...rest, category: muscleGroup, description: technique };
}
// Не передаємо id навіть тоді, коли у функцію потрапила повна картка.
function toBody({ id, category, description, level, ...rest }) {
    return {
        ...rest,
        muscleGroup: category,
        technique: description,
        level,
        levelOrder: level === undefined ? undefined : levels[level].step,
    };
}
function parseOrThrow(parse) {
    try {
        return parse();
    }
    catch (error) {
        throw new ParseError({ cause: error });
    }
}
export function createHttpService(baseUrl, fetchFn = fetch) {
    async function getList(path, params, isItem, signal) {
        const url = buildUrl(baseUrl, path, params);
        const text = await requestText(fetchFn, url, signal);
        return parseOrThrow(() => parseList(text, isItem, 'strict'));
    }
    async function getExercises(params, signal) {
        const records = await getList('exercises', params, isApiExercise, signal);
        return records.map(toExercise);
    }
    async function requestItem(id, method, signal, patch) {
        if (id.trim() === '' || id === '.' || id === '..')
            throw new NotFoundError(id);
        const url = buildUrl(baseUrl, `exercises/${encodeURIComponent(id)}`);
        try {
            return await requestText(fetchFn, url, signal, method, patch && toBody(patch));
        }
        catch (error) {
            if (error instanceof HttpError && error.status === 404)
                throw new NotFoundError(id);
            throw error;
        }
    }
    function readItem(text, expected) {
        const item = parseOrThrow(() => parseOne(text, isApiExercise));
        if (item === null || !item.id.trim() || (expected !== undefined && item.id !== expected)) {
            throw new ParseError();
        }
        return toExercise(item);
    }
    return {
        async getPage(query, signal) {
            const url = buildUrl(baseUrl, 'exercises', buildCatalogParams(query));
            const text = await requestText(fetchFn, url, signal);
            const page = parseOrThrow(() => parsePageResponse(text, isApiExercise));
            if (page === null)
                throw new ParseError();
            return { ...page, data: page.data.map(toExercise) };
        },
        async createItem(item, signal) {
            const url = buildUrl(baseUrl, 'exercises');
            return readItem(await requestText(fetchFn, url, signal, 'POST', toBody(item)));
        },
        async updateItem(id, patch, signal) {
            return readItem(await requestItem(id, 'PATCH', signal, patch), id);
        },
        async deleteItem(id, signal) {
            await requestItem(id, 'DELETE', signal);
        },
        getItems(signal) {
            return getExercises({}, signal);
        },
        async getItem(id, signal) {
            return readItem(await requestItem(id, 'GET', signal), id);
        },
        getItemsByCategory(muscleGroup, signal, excludeLevel) {
            const params = { muscleGroup };
            if (excludeLevel !== undefined)
                params['level:ne'] = excludeLevel;
            return getExercises(params, signal);
        },
        searchItems(query, signal) {
            return getExercises(buildSearchParams(query), signal);
        },
        getReviews(itemId, signal) {
            return getList('comments', { itemId }, isReview, signal);
        },
    };
}
//# sourceMappingURL=http-service.js.map