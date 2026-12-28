import { buildImagePath, buildSrcset, CARD_SIZES, hasIllustration, IMAGE_WIDTHS } from './images.js';
import { withSource } from './navigation.js';
import { categoryLabels, levels } from './data.js';
import { requireElement } from './dom.js';
import { buildDetailsUrl, buildImageSources, formatDate, formatDuration, formatReps } from './format.js';
import { createHighlightedText } from './highlight.js';
export function createCard(item, template, query = '') {
    const fragment = document.importNode(template.content, true);
    const card = requireElement('.card', HTMLElement, fragment);
    const field = (name, type) => requireElement(`[data-field="${name}"]`, type, card);
    const level = levels[item.level];
    card.dataset.id = item.id;
    card.dataset.category = item.category;
    const link = requireElement('.card__link', HTMLAnchorElement, card);
    link.replaceChildren(...createHighlightedText(item.title, query));
    link.href = withSource(buildDetailsUrl(item.id), new URL(document.baseURI));
    const image = requireElement('.card__image', HTMLImageElement, card);
    image.width = 640;
    image.height = 480;
    image.loading = 'lazy';
    image.alt = item.imageAlt;
    if (hasIllustration(item)) {
        // Вузький бічний список використовує фактичну ширину лінивого зображення.
        image.sizes = template.hasAttribute('data-auto-size') ? 'auto, ' + CARD_SIZES : CARD_SIZES;
        image.srcset = buildSrcset(item.id, IMAGE_WIDTHS);
        image.src = buildImagePath(item.id, 640);
    }
    else {
        const sources = buildImageSources(item.image);
        if (sources.srcset) {
            image.sizes = CARD_SIZES;
            image.srcset = sources.srcset;
        }
        image.src = sources.src;
    }
    field('category', HTMLElement).textContent = categoryLabels[item.category];
    const date = field('date', HTMLTimeElement);
    date.textContent = formatDate(item.addedAt);
    date.dateTime = item.addedAt;
    const state = field('state', HTMLElement);
    state.dataset.done = String(item.done);
    state.textContent = item.done ? 'Виконано' : 'Ще не виконано';
    field('description', HTMLParagraphElement).replaceChildren(...createHighlightedText(item.description, query));
    const full = field('full', HTMLParagraphElement);
    full.textContent = item.fullDescription;
    full.id = `description-${item.id}`;
    const duration = field('duration', HTMLDataElement);
    duration.value = String(item.duration);
    duration.textContent = formatDuration(item.duration);
    const reps = field('reps', HTMLDataElement);
    reps.value = String(item.reps);
    reps.textContent = formatReps(item.reps);
    const levelElement = field('level', HTMLElement);
    levelElement.className = `level level--${level.step}`;
    levelElement.textContent = level.label;
    requireElement('[data-action="toggle-description"]', HTMLButtonElement, card)
        .setAttribute('aria-controls', `description-${item.id}`);
    return card;
}
//# sourceMappingURL=card.js.map