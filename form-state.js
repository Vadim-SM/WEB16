import { requireElement } from './dom.js';
import { fillForm, imageFieldValue } from './form-data.js';
export function getFormView(selector) {
    return {
        form: requireElement(selector, HTMLFormElement),
        summary: requireElement('#error-summary', HTMLElement),
        status: requireElement('#form-status', HTMLElement),
        retry: requireElement('#form-retry', HTMLButtonElement),
        content: requireElement('#form-content', HTMLElement),
    };
}
export function setPending(view, busy, message = '') {
    view.form.setAttribute('aria-busy', String(busy));
    for (const button of view.form.querySelectorAll('button'))
        button.disabled = busy;
    if (busy)
        view.status.textContent = message;
}
export function fillItemForm(form, item) {
    fillForm(form, item, document.baseURI);
}
// У формі видно повну адресу, а старі зображення зберігаються як локальні основи шляху.
export function mergeFormValues(original, input, base) {
    const shown = imageFieldValue(original.image, base);
    return {
        ...input,
        image: (input.image ?? '') === shown ? original.image : input.image,
        imageAlt: original.imageAlt,
        fullDescription: original.fullDescription,
        programLevels: original.programLevels,
    };
}
//# sourceMappingURL=form-state.js.map