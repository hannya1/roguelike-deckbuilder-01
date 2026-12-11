import { TURN_ENERGY, HAND_SIZE } from './config.js';
import { cardInfo } from './cards.js';
import { createPiles, drawCards, discardHand } from './deck.js';
import { encounter, makeEnemy, enemyIntent } from './enemies.js';

export function beginCombat(run, type, rng) {
  const player = run.player;
  Object.assign(player, { block: 0, burn: 0, weak: 0, vulnerable: 0, strength: 0 });
  const combat = {
    player, enemies: encounter(type, run.floor, rng), piles: createPiles(run.deck, rng),
    type, floor: run.floor, phase: 'player', turn: 0, energy: 0, maxEnergy: TURN_ENERGY,
    powers: { core: 0, bellows: 0, flare: 0 }, firstAttack: true, cardsThisTurn: 0,
    played: 0, defeated: 0, gold: 0, relics: run.relics, floats: [], shake: 0,
    log: ['Keep the lantern burning.'], queue: [], delay: 0, selected: -1,
  };
  startPlayerTurn(combat, rng);
  return combat;
}
function say(combat, message) {
  combat.log.push(message);
  if (combat.log.length > 3) combat.log.shift();
}
function float(combat, unit, message, color = '#ffcf78') {
  combat.floats.push({ target: unit.uid || 'player', text: message, color, life: 1.1 });
}
export function attackDamage(attacker, target, base) {
  return Math.max(0, Math.floor((base + (attacker.strength || 0)) * (attacker.weak ? 0.75 : 1) * (target.vulnerable ? 1.5 : 1)));
}
function damage(combat, unit, amount, direct = false) {
  const absorbed = direct ? 0 : Math.min(unit.block, amount);
  unit.block -= absorbed;
  const lost = Math.min(unit.hp, Math.max(0, amount - absorbed));
  unit.hp -= lost;
  float(combat, unit, lost ? '−' + lost : 'Blocked', lost ? '#ffb18a' : '#83cdbb');
  if (lost) combat.shake = 0.2;
  if (unit.kind === 'king' && unit.hp > 0 && unit.hp <= unit.maxHp / 2 && !unit.halfSummoned) {
    unit.halfSummoned = true;
    summon(combat, true);
    say(combat, 'The broken crown calls a Cinder Mite!');
  }
}
function summon(combat, threshold = false) {
  // Reserve room for the crown's one-time summon even when its regular guard is full.
  if (!threshold && combat.enemies.filter(enemy => enemy.hp > 0).length >= 3) return;
  const mite = makeEnemy('mite', combat.floor);
  const empty = combat.enemies.findIndex(enemy => enemy.hp <= 0 && enemy.kind !== 'king');
  if (empty >= 0) {
    countDeath(combat, combat.enemies[empty]);
    combat.enemies[empty] = mite;
  } else combat.enemies.push(mite);
}
function countDeath(combat, enemy) {
  if (enemy.hp <= 0 && !enemy.counted) {
    enemy.counted = true;
    combat.defeated++;
    combat.gold += enemy.gold;
  }
}
function settle(combat) {
  for (const enemy of combat.enemies) countDeath(combat, enemy);
  if (combat.player.hp <= 0) combat.phase = 'lost';
  else if (combat.enemies.every(enemy => enemy.hp <= 0)) combat.phase = 'won';
  return combat.phase === 'won' || combat.phase === 'lost';
}
function burnTick(combat, unit) {
  if (unit.burn > 0) {
    damage(combat, unit, unit.burn, true);
    unit.burn--;
  }
}
function startPlayerTurn(combat, rng) {
  const player = combat.player;
  combat.turn++;
  combat.phase = 'player';
  combat.cardsThisTurn = 0;
  player.block = 0;
  burnTick(combat, player);
  if (settle(combat)) return;
  player.strength += combat.powers.core;
  combat.energy = TURN_ENERGY + (combat.turn === 1 && combat.relics.includes('charm') ? 1 : 0);
  drawCards(combat.piles, HAND_SIZE, rng);
  say(combat, `Turn ${combat.turn} · Choose a card, then its target.`);
}
export function cardCost(combat, card) {
  return combat.powers.flare && combat.cardsThisTurn === 0 ? 0 : cardInfo(card).cost;
}
export function playCard(combat, index, targetId, rng) {
  if (combat.phase !== 'player') return false;
  const card = combat.piles.hand[index];
  if (!card) return false;
  const info = cardInfo(card);
  const cost = cardCost(combat, card);
  if (cost > combat.energy) { say(combat, 'Not enough Ember for that card.'); return false; }
  const target = info.target === 'enemy' ? combat.enemies.find(enemy => enemy.uid === targetId && enemy.hp > 0) : targetId === 'player' ? combat.player : null;
  if (!target) { say(combat, info.target === 'self' ? 'Click Wren to use this card.' : 'Click a living enemy to target it.'); return false; }
  combat.energy -= cost;
  combat.piles.hand.splice(index, 1);
  combat.cardsThisTurn++;
  combat.played++;
  combat.selected = -1;
  const player = combat.player;
  if (info.damage) {
    const bonus = combat.firstAttack && combat.relics.includes('whetstone') ? 2 : 0;
    combat.firstAttack = false;
    const targets = info.all ? combat.enemies.filter(enemy => enemy.hp > 0) : [target];
    for (const enemy of targets) {
      const base = info.burningDamage && enemy.burn ? info.burningDamage : info.damage;
      for (let hit = 0; hit < (info.hits || 1) && enemy.hp > 0; hit++) damage(combat, enemy, attackDamage(player, enemy, base + bonus));
      if (info.vulnerable && enemy.hp > 0) enemy.vulnerable += info.vulnerable;
    }
  }
  if (info.block) { player.block += info.block; float(combat, player, '+' + info.block + ' Block', '#83cdbb'); }
  const multiplier = 2 ** Math.min(4, combat.powers.bellows);
  if (info.burn) { target.burn += info.burn * multiplier; float(combat, target, '+' + info.burn * multiplier + ' Burn'); }
  if (info.allBurn) for (const enemy of combat.enemies) if (enemy.hp > 0) enemy.burn += info.allBurn * multiplier;
  if (info.cleanse) { player.weak = 0; player.vulnerable = 0; }
  if (info.heal) { player.hp = Math.min(player.maxHp, player.hp + info.heal); float(combat, player, '+' + info.heal + ' HP', '#83cdbb'); }
  if (info.power) combat.powers[info.power]++;
  if (info.energy) combat.energy += info.energy;
  if (info.draw) drawCards(combat.piles, info.draw, rng);
  if (info.type === 'power' || info.exhaust) combat.piles.exhaust.push(card);
  else combat.piles.discard.push(card);
  say(combat, `${info.name}${info.power ? ' is kindled for this combat.' : '.'}`);
  settle(combat);
  return true;
}
export function endTurn(combat) {
  if (combat.phase !== 'player') return false;
  discardHand(combat.piles);
  combat.selected = -1;
  combat.player.weak = Math.max(0, combat.player.weak - 1);
  combat.phase = 'enemies';
  combat.queue = combat.enemies.filter(enemy => enemy.hp > 0).map(enemy => enemy.uid);
  combat.delay = 0.35;
  say(combat, 'The Emberdeep stirs…');
  return true;
}
export function updateCombat(combat, dt, rng) {
  combat.shake = Math.max(0, combat.shake - dt);
  for (const entry of combat.floats) entry.life -= dt;
  combat.floats = combat.floats.filter(entry => entry.life > 0);
  if (combat.phase !== 'enemies') return;
  combat.delay -= dt;
  if (combat.delay > 0) return;
  if (!combat.queue.length) {
    combat.player.vulnerable = Math.max(0, combat.player.vulnerable - 1);
    startPlayerTurn(combat, rng);
    return;
  }
  const enemy = combat.enemies.find(item => item.uid === combat.queue.shift());
  combat.delay = 0.55;
  if (!enemy || enemy.hp <= 0) return;
  enemy.block = 0;
  burnTick(combat, enemy);
  if (settle(combat) || enemy.hp <= 0) return;
  const intent = enemy.intent;
  const player = combat.player;
  if (intent.type === 'attack') for (let hit = 0; hit < intent.hits && player.hp > 0; hit++) damage(combat, player, attackDamage(enemy, player, intent.amount));
  if (intent.type === 'block') { enemy.block += intent.amount; float(combat, enemy, '+' + intent.amount + ' Block', '#83cdbb'); }
  if (intent.type === 'weak') { player.weak += intent.amount; float(combat, player, 'Weak ' + intent.amount, '#c7a4e1'); }
  if (intent.type === 'burn') { player.burn += intent.amount; float(combat, player, 'Burn ' + intent.amount); }
  if (intent.type === 'buff') { enemy.strength += intent.amount; float(combat, enemy, '+' + intent.amount + ' Strength'); }
  if (intent.type === 'summon') summon(combat);
  say(combat, `${enemy.name}: ${intent.type}.`);
  enemy.weak = Math.max(0, enemy.weak - 1);
  enemy.vulnerable = Math.max(0, enemy.vulnerable - 1);
  enemy.step++;
  enemy.intent = enemyIntent(enemy);
  settle(combat);
}
