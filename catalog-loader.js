import { catalogUrl, readCatalogQuery } from './catalog-query.js';
import { renderCatalogState } from './catalog-view.js';
import { debounce } from './debounce.js';
import { fillFilterForm, readQueryFromForm } from './filter-form.js';
import { createLatestRequest } from './latest-request.js';
import { describeError, toListState } from './load-state.js';
import { readLinkTarget, renderPagination } from './pagination-view.js';
import { DEFAULT_QUERY } from './types/catalog-query.js';
function writeAddress(state, push) {
    const url = catalogUrl(state, new URL(location.href));
    if (url.href === location.href)
        return;
    if (push)
        history.pushState(null, '', url);
    else
        history.replaceState(null, '', url);
}
export async function loadCatalog(service, view, state, signal, focus = false) {
    renderCatalogState(view, { status: 'loading' }, state);
    try {
        const page = await service.getPage(state, signal);
        if (signal.aborted)
            return;
        const actual = { ...state, page: page.page };
        if (page.page !== state.page)
            writeAddress(actual, false);
        renderCatalogState(view, toListState(page.data), actual, page);
        renderPagination(view.nav, actual, page.pages);
    }
    catch (error) {
        if (signal.aborted)
            return;
        renderCatalogState(view, { status: 'error', ...describeError(error) }, state);
    }
    if (focus)
        view.heading.focus();
}
export function setupCatalog(service, view, form, search) {
    const nextSignal = createLatestRequest();
    function show(state, push, focus = false) {
        const signal = nextSignal();
        fillFilterForm(form, state);
        writeAddress(state, push);
        void loadCatalog(service, view, state, signal, focus);
    }
    const restore = () => show(readCatalogQuery(new URLSearchParams(location.search)), false);
    const schedule = debounce((signal) => {
        if (!signal.aborted)
            void loadCatalog(service, view, readQueryFromForm(form), signal);
    }, 250);
    search.addEventListener('input', () => {
        const signal = nextSignal();
        writeAddress(readQueryFromForm(form), false);
        schedule(signal);
    });
    form.addEventListener('change', (event) => {
        if (event.target !== search)
            show(readQueryFromForm(form), true);
    });
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        show(readQueryFromForm(form), true);
    });
    form.addEventListener('reset', (event) => {
        event.preventDefault();
        show(DEFAULT_QUERY, true);
        search.focus();
    });
    view.nav.addEventListener('click', (event) => {
        const target = readLinkTarget(event);
        if (target === null)
            return;
        event.preventDefault();
        show(target, true, true);
    });
    view.retry.addEventListener('click', restore);
    view.reset.addEventListener('click', () => form.reset());
    window.addEventListener('popstate', restore);
    restore();
}
//# sourceMappingURL=catalog-loader.js.map