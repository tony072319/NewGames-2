import { deskGain, deskBase, CHORE_COST, STORY_COST } from '../engine.js';
let bad = 0;
for (const turn of [0, 3]) for (const stories of [1, 2]) for (const chores of [4, 5, 6, 7, 8]) for (let mine = 0; mine <= chores; mine++) {
  const desk = [...Array(stories)].map(() => ({ k: 'story', done: { by: 'you' } })).concat([...Array(chores)].map((_, i) => ({ k: 'chore', done: i < mine ? { by: 'you' } : null })));
  const s = { turn, realm: 0, v: { d: 50 }, relics: [], desk, cost: stories * STORY_COST + mine * CHORE_COST };
  const g = deskGain(s, {});
  if (mine < chores && !(g > 0)) { bad++; console.log('ZERO', turn, stories, chores, mine); }
  if (mine > 0) {
    const s2 = { ...s, desk: desk.map((it, i) => (i === stories + mine - 1 ? { ...it, done: null } : it)), cost: s.cost - CHORE_COST };
    if (deskGain(s2, {}) < g - 1e-9) { bad++; console.log('DROP', turn, stories, chores, mine); }
  }
  if (turn === 3 && stories === 2 && chores === 6) console.log(`2要事6庶务 亲批${mine}件：基数 ${deskBase(s)}（旧 ${Math.max(0, 3 - s.cost)}）`);
}
console.log(bad ? `FAIL ${bad}` : 'OK 不出现+0，多交不减');
