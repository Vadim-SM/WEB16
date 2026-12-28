export const IMAGE_WIDTHS = [320, 480, 640, 960];
export const TECHNIQUE_WIDTHS = [640, 1280];
// Від ширини сторінки віднімаємо два поля по 1rem, панель з проміжком
// (19.5rem від 64rem) та по 1rem між сусідніми картками. Фото займає всю картку.
export const CARD_SIZES = [
    '(width >= 76rem) calc((min(100vw, 82rem) - 23.5rem) / 3)',
    '(width >= 64rem) calc((100vw - 22.5rem) / 2)',
    '(width >= 40rem) calc((100vw - 3rem) / 2)',
    'calc(100vw - 2rem)',
].join(', ');
export function buildImagePath(id, width, wide = false) {
    const dir = wide ? 'media/technique' : 'images';
    return `${dir}/${encodeURIComponent(id)}-${width}.webp`;
}
export function buildSrcset(id, widths, wide = false) {
    return widths.map((width) => `${buildImagePath(id, width, wide)} ${width}w`).join(', ');
}
// Ілюстрації постачаються для 18 початкових записів. Указане у формі
// посилання має пріоритет. Для нових записів не вигадуємо файлів на сервері.
export function hasIllustration({ id, image }) {
    return /^ex-(?:[1-9]|1[0-8])$/.test(id)
        && (image === null ? id === 'ex-17' : /^images\/[a-z]+$/.test(image));
}
//# sourceMappingURL=images.js.map