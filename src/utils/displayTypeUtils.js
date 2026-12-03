// Mirrors the semantic colour aliases in the themes (--color-new: var(--color-blue), …)
const displayTypeColors = new Map([
  ['default', 'grey'],
  ['draft', 'blue'],
  ['new', 'blue'],
  ['editing', 'orange'],
  ['edited', 'orange'],
  ['ongoing', 'orange'],
  ['incomplete', 'blue'],
  ['disabling', 'grey'],
  ['disabled', 'grey'],
  ['inactive', 'grey'],
  ['waiting', 'grey'],
  ['deleting', 'grey'],
  ['deleted', 'grey'],
  ['finishing', 'green'],
  ['finished', 'green'],
  ['signed', 'purple'],
  ['error', 'red'],
  ['good', 'green'],
  ['bad', 'red'],
  ['red', 'red'],
  ['green', 'green'],
  ['blue', 'blue'],
  ['black', 'black'],
  ['purple', 'purple'],
  ['orange', 'orange'],
  ['yellow', 'yellow'],
  ['teal', 'teal'],
]);

const transitionalDisplayTypes = new Set([
  'draft',
  'editing',
  'disabling',
  'finishing',
  'deleting',
]);

// List and data grid categories only style settled states
const settledDisplayTypes = new Map([
  ['editing', 'edited'],
  ['disabling', 'disabled'],
  ['finishing', 'finished'],
  ['deleting', 'deleted'],
]);

/** All supported `displayType` values (without `-full`). */
export const DISPLAY_TYPES = Object.freeze([...displayTypeColors.keys()]);

/** Normalises a dictionary `displayType`: drops `-full`, unknown values become `default`. */
export function resolveDisplayType(displayType) {
  const type = String(displayType ?? '').replace(/-full$/, '');
  return displayTypeColors.has(type) ? type : 'default';
}

/** The base colour a dictionary `displayType` is drawn with. */
export function getDisplayTypeColor(displayType) {
  return displayTypeColors.get(resolveDisplayType(displayType));
}

/** In-progress states (LxStateDisplay draws them outlined). */
export function isTransitionalDisplayType(displayType) {
  return transitionalDisplayTypes.has(resolveDisplayType(displayType));
}

/** Drawn outlined: in-progress states and plain colours without `-full`. */
export function isOutlinedDisplayType(displayType) {
  const type = resolveDisplayType(displayType);
  if (transitionalDisplayTypes.has(type)) return true;
  return displayTypeColors.get(type) === type && !String(displayType).endsWith('-full');
}

/** LxList / LxDataGrid category class; `default` and unknown values get no category. */
export function getCategoryClass(displayType) {
  const type = resolveDisplayType(displayType);
  if (type === 'default') return null;
  return `lx-category-${settledDisplayTypes.get(type) ?? type}`;
}
