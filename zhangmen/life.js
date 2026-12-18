import { cast } from "./cast.js";
// 初见、经年、暮年。按剧情节点匹配，支线代述、后辈接棒时不借用前人的脸。
const portraits = new Map();
function assign(person, stages) {
  stages.forEach((keys, i) => {
    for (const key of keys.split(' ')) {
      portraits.set('lg_' + person + key, 'art/life/' + person + (i + 1) + '.webp');
    }
  });
}
assign('teng', ['1 2a 3', '4a', '6 7a 7b']);
assign('chang', ['1 2a', '3a 4a 4c 5', '3b 6a 6b 7']);
assign('ji', ['1 2', '3a 3b 4 4b 5b 5c', '6b 6c 6e']);
assign('wen', ['1 2a', '4a 4b 4c', '5 6a 6b 6c 7']);

export function portrait(id) {
  return portraits.get(id) || cast.find(c=>c.ids.includes(id))?.src || '';
}
