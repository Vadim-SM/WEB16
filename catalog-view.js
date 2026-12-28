import { updateFavoritesCount } from './actions.js';
import { renderCatalog } from './catalog.js';
import { calculateStats, countByCategory, countByLevel } from './collection.js';
import { categoryLabel, pluralize } from './format.js';
import { renderStats } from './stats.js';
const FORMS = { one: 'вправу', few: 'вправи', many: 'вправ', other: 'вправи' };
function emptyMessage({ query, category }) {
    const group = category === 'all' ? '' : ` у групі «${categoryLabel(category)}»`;
    if (query.trim() !== '')
        return `За запитом «${query.trim()}»${group} нічого не знайдено.`;
    return group === '' ? 'Каталог поки порожній.' : `Немає вправ${group}.`;
}
export function renderCatalogState(view, state, filters, page) {
    const { list, stats, status } = view;
    view.nav.hidden = true;
    const loading = state.status === 'loading';
    list.setAttribute('aria-busy', String(loading));
    list.hidden = state.status === 'empty' || state.status === 'error';
    view.empty.hidden = state.status !== 'empty';
    view.error.hidden = state.status !== 'error';
    view.retry.hidden = state.status !== 'error' || !state.canRetry;
    const items = state.status === 'success' ? state.data : [];
    renderStats(calculateStats(items), countByCategory(items), countByLevel(items), stats);
    // Резервуємо місце під ті самі підписи, але не показуємо хибних нулів.
    if (loading || state.status === 'error') {
        for (const value of stats.querySelectorAll('dd'))
            value.textContent = '—';
    }
    switch (state.status) {
        case 'loading':
            status.textContent = 'Завантаження…';
            list.replaceChildren(...Array.from({ length: 6 }, () => view.skeleton.content.cloneNode(true)));
            break;
        case 'success':
            renderCatalog(state.data, list, view.template, filters.query);
            status.textContent = page === undefined ? '' :
                `Знайдено ${page.total} ${pluralize(page.total, FORMS)} · Сторінка ${page.page} з ${page.pages}`;
            break;
        case 'empty':
            list.replaceChildren();
            status.textContent = 'Нічого не знайдено';
            view.emptyText.textContent = emptyMessage(filters);
            view.reset.hidden = filters.query.trim() === '' && filters.category === 'all' && filters.level === 'all';
            if (filters.level !== 'all')
                view.emptyText.textContent = 'За вибраними умовами вправ немає.';
            if (page !== undefined && page.total > 0) {
                status.textContent = `Усього записів ${page.total} · Сторінка ${page.page} з ${page.pages}`;
                view.emptyText.textContent = 'На цій сторінці немає коректних даних для показу.';
            }
            break;
        case 'error':
            list.replaceChildren();
            status.textContent = 'Помилка завантаження';
            view.errorText.textContent = state.message;
            break;
        default: {
            const unreachable = state;
            return unreachable;
        }
    }
    updateFavoritesCount(list, view.counter);
}
//# sourceMappingURL=catalog-view.js.map