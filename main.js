import { showNotice } from './notice.js';
import { handleCatalogClick } from './actions.js';
import { setupCatalog } from './catalog-loader.js';
import { readDataSource } from './config.js';
import { createService } from './create-service.js';
import { requireElement } from './dom.js';
import { setupNavigation } from './navigation.js';
const url = new URL(window.location.href);
const service = createService(readDataSource(url), url.search);
setupNavigation(url);
showNotice(url, requireElement('#notice', HTMLElement));
const form = requireElement('#filters-form', HTMLFormElement);
const queryInput = requireElement('#query', HTMLInputElement);
const view = {
    heading: requireElement('#catalog-title', HTMLHeadingElement),
    nav: requireElement('#pagination', HTMLElement),
    list: requireElement('#catalog-list', HTMLUListElement),
    template: requireElement('#card-template', HTMLTemplateElement),
    skeleton: requireElement('#skeleton-template', HTMLTemplateElement),
    status: requireElement('#results-message', HTMLElement),
    stats: requireElement('#stats-list', HTMLElement),
    counter: requireElement('#favorites-count', HTMLElement),
    empty: requireElement('#catalog-empty', HTMLElement),
    emptyText: requireElement('#empty-message', HTMLElement),
    reset: requireElement('#reset-filters', HTMLButtonElement),
    error: requireElement('#catalog-error', HTMLElement),
    errorText: requireElement('#catalog-error-message', HTMLElement),
    retry: requireElement('#catalog-retry', HTMLButtonElement),
};
view.list.addEventListener('click', (event) => handleCatalogClick(event, view.list, view.counter));
setupCatalog(service, view, form, queryInput);
//# sourceMappingURL=main.js.map