// {名} -> protagonist name; {g:男说法|女说法} -> by gender.
export function renderText(tpl, state) {
  if (!tpl) return '';
  return tpl
    .replaceAll('{名}', state.name)
    .replace(/\{g:([^|{}]*)\|([^|{}]*)\}/g, (_, m, f) => (state.gender === 'f' ? f : m));
}
