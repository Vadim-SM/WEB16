import { normalize } from './collection.js';
import { isCategoryFilter, isLevel, isSortKey } from './guards.js';
import { DEFAULT_QUERY, PER_PAGE } from './types/catalog-query.js';
// Числовий ранг забезпечує послідовність beginner → medium → high.
const SORT_PARAMS = {
    'title-asc': 'title',
    'level-asc': 'levelOrder,title',
    'reps-asc': 'reps,title',
    'reps-desc': '-reps,title',
    'date-desc': '-addedAt,title',
};
export function readCatalogQuery(params) {
    const category = params.get('category') ?? '';
    const level = params.get('level') ?? '';
    const sort = params.get('sort') ?? '';
    const raw = params.get('page') ?? '';
    const page = Number(raw);
    return {
        query: (params.get('q') ?? params.get('search') ?? '').trim(),
        category: isCategoryFilter(category) ? category : DEFAULT_QUERY.category,
        level: isLevel(level) ? level : DEFAULT_QUERY.level,
        sort: isSortKey(sort) ? sort : DEFAULT_QUERY.sort,
        page: /^[1-9]\d*$/.test(raw) && Number.isSafeInteger(page) ? page : 1,
    };
}
export function writeCatalogQuery(state) {
    const params = new URLSearchParams();
    if (state.query.trim())
        params.set('q', state.query.trim());
    if (state.category !== 'all')
        params.set('category', state.category);
    if (state.level !== 'all')
        params.set('level', state.level);
    if (state.sort !== DEFAULT_QUERY.sort)
        params.set('sort', state.sort);
    if (state.page !== 1)
        params.set('page', String(state.page));
    return params.toString();
}
export function catalogUrl(state, current) {
    const target = new URL(current);
    target.search = writeCatalogQuery(state);
    for (const key of ['source', 'delay', 'failureRate']) {
        const value = current.searchParams.get(key);
        if (value !== null)
            target.searchParams.set(key, value);
    }
    return target;
}
export function buildWhere(state) {
    const where = {};
    if (state.category !== 'all')
        where.muscleGroup = { eq: state.category };
    if (state.level !== 'all')
        where.level = { eq: state.level };
    const contains = normalize(state.query);
    if (contains)
        where.or = [{ title: { contains } }, { technique: { contains } }];
    return Object.keys(where).length ? where : null;
}
export function buildCatalogParams(state, perPage = PER_PAGE) {
    const params = {
        _sort: SORT_PARAMS[state.sort], _page: String(state.page), _per_page: String(perPage),
    };
    const where = buildWhere(state);
    if (where !== null)
        params._where = JSON.stringify(where);
    return params;
}
//# sourceMappingURL=catalog-query.js.map