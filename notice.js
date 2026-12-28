export const NOTICES = {
    created: 'Позицію додано',
    updated: 'Зміни збережено',
    deleted: 'Позицію видалено',
};
export function readNotice(value) {
    return value === 'created' || value === 'updated' || value === 'deleted' ? value : null;
}
export function showNotice(url, status) {
    if (!url.searchParams.has('notice'))
        return;
    const notice = readNotice(url.searchParams.get('notice'));
    status.textContent = notice === null ? '' : NOTICES[notice];
    url.searchParams.delete('notice');
    history.replaceState(null, '', url);
}
//# sourceMappingURL=notice.js.map