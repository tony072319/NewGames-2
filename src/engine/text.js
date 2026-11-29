// {名} -> protagonist name; {g:男说法|女说法} -> by gender;
// {亲:有爹娘的说法|无父无母的说法} -> by whether this life has parents (flag no_parents).
export function renderText(tpl, state) {
  if (!tpl) return '';
  return tpl
    .replaceAll('{名}', state.name)
    .replace(/\{g:([^|{}]*)\|([^|{}]*)\}/g, (_, m, f) => (state.gender === 'f' ? f : m))
    .replace(/\{亲:([^|{}]*)\|([^|{}]*)\}/g, (_, has, none) => (state.flags?.no_parents ? none : has));
}
