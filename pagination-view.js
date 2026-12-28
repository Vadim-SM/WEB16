import { catalogUrl, readCatalogQuery } from './catalog-query.js';
export function renderPagination(nav, state, pages) {
    nav.hidden = pages <= 1;
    nav.replaceChildren();
    if (nav.hidden)
        return;
    const list = document.createElement('ul');
    const url = new URL(window.location.href);
    function add(page, text) {
        const li = document.createElement('li');
        const control = document.createElement(page === state.page ? 'span' : 'a');
        control.textContent = text;
        if (control instanceof HTMLAnchorElement) {
            control.href = catalogUrl({ ...state, page }, url).href;
            control.setAttribute('aria-label', text === String(page) ? `Сторінка ${page}` : text);
        }
        else {
            control.setAttribute('aria-current', 'page');
        }
        li.append(control);
        list.append(li);
    }
    if (state.page > 1)
        add(state.page - 1, 'Назад');
    const visible = new Set([1, pages, state.page - 1, state.page, state.page + 1]);
    let last = 0;
    for (const page of Array.from(visible).sort((a, b) => a - b)) {
        if (page < 1 || page > pages)
            continue;
        if (page > last + 1) {
            const gap = document.createElement('li');
            gap.textContent = '…';
            list.append(gap);
        }
        add(page, String(page));
        last = page;
    }
    if (state.page < pages)
        add(state.page + 1, 'Далі');
    nav.append(list);
}
export function readLinkTarget(event) {
    if (event.button !== 0 || event.defaultPrevented || event.metaKey || event.ctrlKey
        || event.shiftKey || event.altKey || !(event.target instanceof Element))
        return null;
    const link = event.target.closest('a[href]');
    if (!(link instanceof HTMLAnchorElement) || link.target || link.hasAttribute('download'))
        return null;
    return readCatalogQuery(new URL(link.href).searchParams);
}
//# sourceMappingURL=pagination-view.js.map