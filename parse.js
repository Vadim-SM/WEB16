import { isCategory, isLevel } from './guards.js';
export function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function isDateString(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value))
        return false;
    const date = new Date(value);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
function isInteger(value, min, max) {
    return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}
function isProgramLevel(value) {
    return isRecord(value)
        && typeof value['level'] === 'string'
        && typeof value['sets'] === 'number'
        && typeof value['reps'] === 'number';
}
export function isExercise(value) {
    if (!isRecord(value)) {
        return false;
    }
    const { id, title, code, category, level, duration, reps, addedAt, done, description, fullDescription, image, imageAlt, programLevels } = value;
    if (!Array.isArray(programLevels)) {
        return false;
    }
    const levels = programLevels;
    return typeof id === 'string' && typeof title === 'string' && typeof code === 'string'
        && typeof category === 'string' && isCategory(category)
        && typeof level === 'string' && isLevel(level)
        && isInteger(duration, 5, 600) && isInteger(reps, 1, 100)
        && isDateString(addedAt) && typeof done === 'boolean'
        && typeof description === 'string' && typeof fullDescription === 'string'
        && (image === null || typeof image === 'string') && typeof imageAlt === 'string'
        && levels.every(isProgramLevel);
}
export function isReview(value) {
    return isRecord(value)
        && typeof value['id'] === 'string'
        && typeof value['itemId'] === 'string'
        && typeof value['author'] === 'string'
        && isInteger(value['rating'], 1, 5)
        && typeof value['text'] === 'string'
        && isDateString(value['createdAt']);
}
export function parseList(json, isItem, mode = 'filter') {
    const data = JSON.parse(json);
    if (!Array.isArray(data)) {
        if (mode === 'strict')
            throw new TypeError('Очікувався масив');
        return [];
    }
    const values = data;
    const items = values.filter(isItem);
    if (mode === 'strict' && items.length !== values.length) {
        throw new TypeError('У списку є некоректний запис');
    }
    return items;
}
export function parseOne(json, isItem) {
    const data = JSON.parse(json);
    return isItem(data) ? data : null;
}
export function isPageResponse(value) {
    if (!isRecord(value) || !Array.isArray(value.data))
        return false;
    const { first, prev, next, last, pages, items } = value;
    if (first !== 1 || !isInteger(pages, 1, Number.MAX_SAFE_INTEGER) || last !== pages
        || !isInteger(items, 0, Number.MAX_SAFE_INTEGER) || value.data.length > items
        || !(prev === null || isInteger(prev, 1, pages - 1)))
        return false;
    const current = prev === null ? first : prev + 1;
    return next === (current === pages ? null : current + 1);
}
export function parsePageResponse(json, isItem) {
    const value = JSON.parse(json);
    if (!isPageResponse(value))
        return null;
    return {
        data: value.data.filter(isItem),
        page: value.prev === null ? value.first : value.prev + 1,
        pages: value.pages,
        total: value.items,
    };
}
//# sourceMappingURL=parse.js.map