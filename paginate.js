import { PER_PAGE } from './types/catalog-query.js';
export function paginate(items, requested, perPage = PER_PAGE) {
    const size = Number.isSafeInteger(perPage) && perPage > 0 ? perPage : PER_PAGE;
    const total = items.length;
    const pages = Math.max(1, Math.ceil(total / size));
    const page = Number.isSafeInteger(requested) ? Math.min(pages, Math.max(1, requested)) : 1;
    const start = (page - 1) * size;
    return { data: items.slice(start, start + size), page, pages, total };
}
//# sourceMappingURL=paginate.js.map