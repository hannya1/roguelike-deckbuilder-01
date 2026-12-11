export const ENEMIES = {
  mite: { name: 'Cinder Mite', hp: 15, gold: 11 },
  hound: { name: 'Ash Hound', hp: 24, gold: 15 },
  imp: { name: 'Soot Imp', hp: 19, gold: 13 },
  golem: { name: 'Grudge Golem', hp: 37, gold: 23 },
  wurm: { name: 'Magma Wurm', hp: 55, gold: 35 },
  king: { name: 'The Hollow King', hp: 112, gold: 60 },
};
export function enemyIntent(enemy) {
  const step = enemy.step;
  switch (enemy.kind) {
    case 'mite': return { type: 'attack', amount: 4, hits: 1 };
    case 'hound': return { type: 'attack', amount: 3, hits: 2 };
    case 'imp': return step % 2 === 0 ? { type: 'weak', amount: 2 } : { type: 'attack', amount: 5, hits: 1 };
    case 'golem': return step % 2 === 0 ? { type: 'block', amount: 13 } : { type: 'attack', amount: 12, hits: 1 };
    case 'wurm': return step % 2 === 0 ? { type: 'burn', amount: 3 } : { type: 'attack', amount: 13, hits: 1 };
    case 'king': return [{ type: 'attack', amount: 14, hits: 1 }, { type: 'summon', amount: 1 }, { type: 'buff', amount: 2 }][step % 3];
    default: return { type: 'attack', amount: 4, hits: 1 };
  }
}
let nextEnemy = 0;
export function makeEnemy(kind, floor = 1) {
  const base = ENEMIES[kind];
  const maxHp = base.hp + (kind === 'king' ? 0 : (floor - 1) * 4);
  const enemy = { ...base, kind, uid: ++nextEnemy, maxHp, hp: maxHp, block: 0, burn: 0, weak: 0, vulnerable: 0, strength: 0, step: 0, counted: false };
  enemy.intent = enemyIntent(enemy);
  return enemy;
}
export function encounter(type, floor, rng) {
  let kinds;
  if (type === 'boss') kinds = floor === 3 ? ['king'] : floor === 2 ? ['wurm', 'imp'] : ['golem', 'mite'];
  else if (type === 'elite') kinds = floor === 1 ? ['wurm'] : ['wurm', 'mite'];
  else {
    const pools = [['mite', 'imp'], ['hound', 'mite'], ['golem'], ['imp', 'hound']];
    kinds = pools[Math.floor(rng() * pools.length)];
  }
  return kinds.map(kind => makeEnemy(kind, floor));
}
export function intentLabel(enemy) {
  const intent = enemy.intent;
  if (intent.type === 'attack') {
    const damage = Math.max(0, Math.floor((intent.amount + enemy.strength) * (enemy.weak ? 0.75 : 1)));
    return `Attack ${damage}${intent.hits > 1 ? ' ×' + intent.hits : ''}`;
  }
  return `${{ weak: 'Apply Weak', burn: 'Apply Burn', block: 'Block', summon: 'Summon', buff: 'Gain Strength' }[intent.type]} ${intent.amount}`;
}
