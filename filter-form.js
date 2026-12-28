import { readFilterState } from './filters.js';
import { readText } from './form-values.js';
import { isLevel } from './guards.js';
export function readQueryFromForm(form) {
    const data = new FormData(form);
    const level = readText(data, 'level');
    const state = readFilterState(data);
    return { ...state, query: state.query.trim(), level: isLevel(level) ? level : 'all', page: 1 };
}
export function fillFilterForm(form, state) {
    for (const key of ['query', 'category', 'level', 'sort']) {
        const field = form.elements.namedItem(key);
        if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement
            || field instanceof RadioNodeList)
            field.value = state[key];
    }
}
//# sourceMappingURL=filter-form.js.map