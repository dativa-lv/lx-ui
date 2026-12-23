export function getDuplicateIds(root = document.body) {
  const ids = [...root.querySelectorAll('[id]')]
    .filter((el) => !el.closest('svg'))
    .map((el) => el.id);
  return [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
}
