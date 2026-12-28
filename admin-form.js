import { getNow, getToday } from './clock.js';
import { requireElement } from './dom.js';
import { NotFoundError } from './errors.js';
import { formDataToItem } from './form-data.js';
import { fillItemForm, mergeFormValues, setPending } from './form-state.js';
import { attachValidation, clearAllErrors, createFieldHandlers, createRuleMap, hideErrorSummary, renderErrorSummary, validateForm, } from './form-validation.js';
import { buildDetailsUrl } from './format.js';
import { diffItem, isEmptyPatch } from './item-diff.js';
import { describeError } from './load-state.js';
import { withSource } from './navigation.js';
import { NOTICES } from './notice.js';
import { ADMIN_RULES, DEPENDENTS } from './validators.js';
function renderMissing(view) {
    view.content.hidden = true;
    view.status.textContent = '';
    view.retry.hidden = true;
    document.title = 'Позицію не знайдено – Каталог вправ';
    requireElement('#edit-title', HTMLElement).textContent = 'Позицію не знайдено';
    requireElement('#crumb-current', HTMLElement).textContent = 'Не знайдено';
    requireElement('#not-found', HTMLElement).hidden = false;
}
function showError(view, error) {
    if (error instanceof NotFoundError && view.form.matches('#edit-form')) {
        renderMissing(view);
        return;
    }
    view.status.textContent = describeError(error).message;
    view.status.dataset.error = 'true';
}
function displayItem(view, item) {
    const title = `Редагування вправи «${item.title}»`;
    document.title = title;
    requireElement('#edit-title', HTMLElement).textContent = title;
    requireElement('#crumb-current', HTMLElement).textContent = item.title;
    fillItemForm(view.form, item);
}
function bindForm(service, view, initial, items) {
    const { form, summary, status } = view;
    const rules = createRuleMap(ADMIN_RULES);
    let original = initial;
    const context = () => ({ items, currentId: original?.id ?? null, today: getToday(), now: getNow() });
    attachValidation(form, createFieldHandlers(form, rules, DEPENDENTS, context));
    if (original) {
        displayItem(view, original);
        setupDeletion(service, view, () => original);
    }
    else {
        renderEditLinks(items);
    }
    async function save() {
        if (form.getAttribute('aria-busy') === 'true')
            return;
        status.textContent = '';
        delete status.dataset.error;
        const errors = validateForm(form, rules, context());
        if (errors.length > 0) {
            renderErrorSummary(summary, errors);
            return;
        }
        hideErrorSummary(summary);
        const input = formDataToItem(new FormData(form));
        if (!input.ok) {
            status.textContent = 'Перевірте вибрані значення форми.';
            return;
        }
        const patch = original && diffItem(original, mergeFormValues(original, input.item, document.baseURI));
        if (patch && isEmptyPatch(patch)) {
            status.textContent = 'Змін немає';
            return;
        }
        setPending(view, true, 'Збереження…');
        try {
            if (original && patch) {
                original = await service.updateItem(original.id, patch);
                displayItem(view, original);
                status.textContent = NOTICES.updated;
            }
            else {
                const created = await service.createItem(input.item);
                const target = buildDetailsUrl(created.id) + '&notice=created';
                location.assign(withSource(target, new URL(location.href)));
            }
        }
        catch (error) {
            showError(view, error);
        }
        finally {
            setPending(view, false);
        }
    }
    form.addEventListener('input', () => {
        if (form.getAttribute('aria-busy') !== 'true')
            status.textContent = '';
    });
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        void save();
    });
    form.addEventListener('reset', (event) => {
        if (original) {
            event.preventDefault();
            fillItemForm(form, original);
        }
        clearAllErrors(form);
        hideErrorSummary(summary);
        status.textContent = '';
    });
}
export function setupForm(service, view, editId) {
    async function load() {
        view.retry.hidden = true;
        delete view.status.dataset.error;
        setPending(view, true, 'Завантаження даних…');
        try {
            if (editId === '')
                throw new NotFoundError(editId);
            const [item, items] = await Promise.all([
                editId === undefined ? null : service.getItem(editId), service.getItems(),
            ]);
            bindForm(service, view, item, items);
            view.content.hidden = false;
            view.status.textContent = '';
        }
        catch (error) {
            view.retry.hidden = true;
            showError(view, error);
            if (!(error instanceof NotFoundError))
                view.retry.hidden = false;
        }
        finally {
            setPending(view, false);
        }
    }
    view.retry.addEventListener('click', () => void load());
    void load();
}
function renderEditLinks(items) {
    const list = requireElement('#edit-list', HTMLUListElement);
    const location = new URL(window.location.href);
    list.replaceChildren(...items.map((item) => {
        const row = document.createElement('li');
        const link = document.createElement('a');
        link.textContent = item.title;
        link.href = withSource('admin-edit.html?' + new URLSearchParams({ id: item.id }), location);
        row.append(link);
        return row;
    }));
    requireElement('#admin-items', HTMLDetailsElement).hidden = items.length === 0;
}
function setupDeletion(service, view, current) {
    const dialog = requireElement('#delete-dialog', HTMLDialogElement);
    const open = requireElement('#delete-open', HTMLButtonElement);
    open.addEventListener('click', () => {
        const item = current();
        if (!item)
            return;
        requireElement('#delete-name', HTMLElement).textContent = item.title;
        dialog.returnValue = 'cancel';
        dialog.showModal();
    });
    dialog.addEventListener('close', async () => {
        const item = current();
        if (!item || dialog.returnValue !== 'confirm')
            return;
        delete view.status.dataset.error;
        setPending(view, true, 'Видалення…');
        try {
            await service.deleteItem(item.id);
            location.assign(withSource('index.html?notice=deleted', new URL(location.href)));
        }
        catch (error) {
            showError(view, error);
        }
        finally {
            setPending(view, false);
        }
    });
}
//# sourceMappingURL=admin-form.js.map