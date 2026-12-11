export const CARDS = {
  slash: { name: 'Ember Slash', type: 'attack', cost: 1, damage: 6, glyph: 'slash', text: 'Deal {damage} damage.' },
  burst: { name: 'Cinder Burst', type: 'attack', cost: 1, damage: 4, all: true, glyph: 'burst', text: 'Deal {damage} to ALL\nenemies.' },
  double: { name: 'Double Strike', type: 'attack', cost: 1, damage: 4, hits: 2, glyph: 'slash', text: 'Deal {damage} damage\ntwice.' },
  immolate: { name: 'Immolate', type: 'attack', cost: 2, damage: 5, burningDamage: 14, glyph: 'flame', text: 'Deal {damage} damage.\nIf Burning: {burningDamage}.' },
  guard: { name: 'Iron Guard', type: 'skill', cost: 1, block: 6, glyph: 'shield', text: 'Gain {block} Block.' },
  kindle: { name: 'Kindle', type: 'skill', cost: 1, target: 'enemy', burn: 3, glyph: 'flame', text: 'Apply 3 Burn.\nFades 1 per turn.' },
  step: { name: 'Spark Step', type: 'skill', cost: 1, draw: 2, glyph: 'spark', text: 'Draw 2 cards.' },
  wall: { name: 'Stonewall', type: 'skill', cost: 2, block: 12, glyph: 'shield', text: 'Gain {block} Block.' },
  douse: { name: 'Douse', type: 'skill', cost: 1, block: 5, cleanse: true, glyph: 'drop', text: 'Clear Weak/Vuln.\nGain {block} Block.' },
  core: { name: 'Molten Core', type: 'power', cost: 1, power: 'core', glyph: 'core', text: 'Turn start:\nGain 1 Strength.' },
  bellows: { name: 'Bellows', type: 'power', cost: 1, power: 'bellows', glyph: 'burst', text: 'Double all Burn\nyou apply.' },
  flare: { name: 'Lantern Flare', type: 'power', cost: 1, power: 'flare', glyph: 'lantern', text: 'First card/turn:\nCosts 0 Ember.' },
  lance: { name: 'Coal Lance', type: 'attack', cost: 2, damage: 8, vulnerable: 2, glyph: 'slash', text: 'Deal {damage} damage.\n2 Vulnerable.' },
  veil: { name: 'Ashen Veil', type: 'skill', cost: 1, block: 4, allBurn: 1, glyph: 'shield', text: 'Gain {block} Block.\n1 Burn to ALL.' },
  mend: { name: 'Hearth Mend', type: 'skill', cost: 1, heal: 5, exhaust: true, glyph: 'core', text: 'Heal 5 HP.\nExhaust.' },
  hymn: { name: 'Furnace Hymn', type: 'skill', cost: 0, energy: 2, draw: 1, exhaust: true, glyph: 'spark', text: 'Gain 2 Ember.\nDraw 1. Exhaust.' },
};
export function makeCard(id, upgrade = null) { return { id, upgrade }; }
export function cardInfo(card) {
  const base = CARDS[card.id];
  const info = { ...base, name: base.name + (card.upgrade ? '+' : '') };
  if (card.upgrade === 'cost') info.cost = Math.max(0, info.cost - 1);
  if (card.upgrade === 'boost') {
    if (info.damage) info.damage += 3;
    if (info.burningDamage) info.burningDamage += 3;
    if (info.block) info.block += 3;
  }
  info.target = info.target || (info.type === 'attack' ? 'enemy' : 'self');
  info.description = info.text.replace(/\{(\w+)\}/g, (_, key) => info[key]);
  return info;
}
export function startingDeck() {
  return ['slash', 'slash', 'slash', 'slash', 'guard', 'guard', 'guard', 'kindle', 'kindle', 'step'].map(id => makeCard(id));
}
export function upgradeOptions(card) {
  const info = cardInfo(card);
  if (card.upgrade) return [];
  const options = [];
  if (info.damage || info.block) options.push({ mode: 'boost', label: info.damage ? '+3 damage' : '+3 Block' });
  if (info.cost > 0) options.push({ mode: 'cost', label: '−1 Ember cost' });
  return options;
}
