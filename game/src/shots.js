import { makeCard } from './cards.js';
import { makeEnemy, enemyIntent } from './enemies.js';
import { beginCombat } from './combat.js';
import { generateMap, finishNode } from './map.js';

export function applyShot(game, shot) {
  if (!['combat', 'map', 'deck', 'boss'].includes(shot)) return false;
  game.frozen = true;
  const run = game.run;
  run.floor = shot === 'boss' ? 3 : 2;
  run.gold = 87;
  run.player.hp = 62;
  run.relics = ['charm', 'whetstone'];
  run.deck.push(makeCard('immolate'), makeCard('burst'), makeCard('core'), makeCard('wall'));
  run.kills = 7;
  run.cardsPlayed = 26;
  run.map = generateMap(run.floor, game.rng);
  finishNode(run.map, 0);
  finishNode(run.map, 1);
  if (shot === 'map') { game.screen = 'map'; return true; }
  run.nodeId = shot === 'boss' ? 7 : 3;
  game.screen = 'combat';
  game.combat = beginCombat(run, shot === 'boss' ? 'boss' : 'combat', game.rng);
  const combat = game.combat;
  combat.enemies = shot === 'boss' ? [makeEnemy('king', 3), makeEnemy('mite', 3)] : [makeEnemy('hound', 2), makeEnemy('imp', 2)];
  combat.enemies[0].hp = shot === 'boss' ? 76 : 18;
  combat.enemies[0].burn = 3;
  if (shot === 'boss') { combat.enemies[0].strength = 2; combat.enemies[0].intent = enemyIntent(combat.enemies[0]); }
  combat.turn = 3;
  combat.energy = 2;
  combat.cardsThisTurn = 1;
  combat.piles.hand = ['slash', 'guard', 'kindle', 'immolate', 'step'].map(id => makeCard(id));
  combat.piles.draw = ['slash', 'guard', 'burst', 'core', 'wall', 'kindle'].map(id => makeCard(id));
  combat.piles.discard = ['slash', 'slash', 'guard'].map(id => makeCard(id));
  combat.player.block = 6;
  combat.powers.core = 1;
  combat.player.strength = 1;
  combat.log = ['Kindle feeds the flame. Immolate finishes the job.', 'Your turn · Choose a card, then a target.'];
  if (shot === 'deck') game.overlay = 'deck';
  return true;
}
