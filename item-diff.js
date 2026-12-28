export const EDITABLE_FIELDS = [
    'title', 'code', 'category', 'level', 'duration', 'reps', 'addedAt', 'done',
    'description', 'fullDescription', 'image', 'imageAlt', 'programLevels',
];
function copyField(patch, source, key) {
    patch[key] = source[key];
}
export function diffItem(original, edited) {
    const patch = {};
    for (const key of EDITABLE_FIELDS) {
        if (JSON.stringify(original[key]) !== JSON.stringify(edited[key])) {
            copyField(patch, edited, key);
        }
    }
    return patch;
}
export function isEmptyPatch(patch) {
    return Object.keys(patch).length === 0;
}
//# sourceMappingURL=item-diff.js.map