import { MAX_HP, RELICS } from './config.js';
import { createRng, seedFromUrl, shuffle } from './random.js';
import { CARDS, startingDeck, makeCard, cardInfo, upgradeOptions } from './cards.js';
import { generateMap, finishNode } from './map.js';
import { beginCombat, playCard, endTurn, updateCombat, cardCost } from './combat.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { applyShot } from './shots.js';
import { blip } from './audio.js';

const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const seed = seedFromUrl();
export const game = {
  seed, rng: createRng(seed), screen: 'title', overlay: null, regions: [],
  pointer: { x: -1, y: -1 }, time: 0, page: 0, frozen: false,
  toast: '', toastTime: 0, run: null, combat: null,
};
function freshRun() {
  return {
    floor: 1, player: { hp: MAX_HP, maxHp: MAX_HP, block: 0 }, gold: 35,
    deck: startingDeck(), relics: [], kills: 0, cardsPlayed: 0,
    map: generateMap(1, game.rng), nodeId: null, nextWeak: 0, nextBurn: 0,
  };
}
function notify(message) { game.toast = message; game.toastTime = 2.8; }
function offers() { return shuffle(Object.keys(CARDS), game.rng).slice(0, 3).map(id => makeCard(id)); }
function start() {
  game.rng = createRng(game.seed);
  game.run = freshRun();
  Object.assign(game, { screen: 'map', combat: null, overlay: null, frozen: false, page: 0, toastTime: 0 });
}
function finishLocation() {
  const run = game.run;
  finishNode(run.map, run.nodeId);
  if (run.map.completed) {
    if (run.floor === 3) { game.screen = 'victory'; blip('win'); return; }
    run.floor++;
    run.map = generateMap(run.floor, game.rng);
    run.player.hp = Math.min(run.player.maxHp, run.player.hp + 12);
    notify('A new depth. The lantern restores 12 HP.');
  }
  game.screen = 'map';
  game.overlay = null;
  game.page = 0;
}
function enterNode(id) {
  const run = game.run;
  if (game.screen !== 'map' || !run.map.available.includes(id)) return;
  const node = run.map.nodes.find(item => item.id === id);
  run.nodeId = id;
  game.node = node;
  if (['combat', 'elite', 'boss'].includes(node.type)) {
    game.combat = beginCombat(run, node.type, game.rng);
    game.combat.player.weak = run.nextWeak;
    game.combat.player.burn = run.nextBurn;
    run.nextWeak = 0;
    run.nextBurn = 0;
    game.screen = 'combat';
  } else {
    game.screen = node.type;
    if (node.type === 'shop') game.offers = offers();
    if (node.type === 'treasure') game.treasure = shuffle(Object.keys(RELICS).filter(id => !run.relics.includes(id)), game.rng)[0] || null;
  }
}
function resolveCombat() {
  const combat = game.combat;
  if (combat.resolved || !['won', 'lost'].includes(combat.phase)) return;
  combat.resolved = true;
  const run = game.run;
  run.kills += combat.defeated;
  run.cardsPlayed += combat.played;
  if (combat.phase === 'lost') { game.screen = 'defeat'; return; }
  run.gold += combat.gold;
  if (run.relics.includes('lantern')) run.player.hp = Math.min(run.player.maxHp, run.player.hp + 4);
  if (combat.type === 'boss' && run.floor === 3) { finishLocation(); return; }
  game.rewardGold = combat.gold;
  game.offers = offers();
  game.screen = 'reward';
  blip('win');
}
function chooseEvent(choice) {
  const run = game.run;
  const variant = game.node.variant;
  if (variant === 0) {
    if (choice === 0) { run.player.hp -= 7; run.deck.push(makeCard('bellows')); notify('The glass flame joins your deck.'); }
    else { const price = Math.min(20, run.gold); run.gold -= price; run.player.hp = Math.min(run.player.maxHp, run.player.hp + 12); notify(`The well restores 12 HP for ${price} gold.`); }
  } else if (variant === 1) {
    if (choice === 0) { run.gold += 45; run.nextWeak += 2; notify('45 gold gained. Begin the next combat with 2 Weak.'); }
    else { run.player.hp -= 8; run.deck.push(makeCard('mend')); notify('8 HP given. Hearth Mend joins your deck.'); }
  } else {
    if (choice === 0) {
      run.player.hp -= 12;
      const index = run.deck.findIndex(card => card.id === 'slash');
      if (index >= 0) run.deck.splice(index, 1);
      else run.gold += 25;
      notify(index >= 0 ? 'An Ember Slash fades from your deck.' : 'The door offers 25 gold instead.');
    } else { run.gold += 24; run.nextBurn += 2; notify('24 gold gained. Begin the next combat with 2 Burn.'); }
  }
  if (run.player.hp <= 0) game.screen = 'defeat';
  else finishLocation();
}
export function dispatch(action, value) {
  const run = game.run;
  if (action === 'start' || action === 'restart') { blip(); start(); return; }
  if (action === 'close') { game.overlay = null; if (game.combat) game.combat.selected = -1; return; }
  if (action === 'deck' || action === 'map') {
    game.overlay = game.overlay === action ? null : action;
    game.page = 0;
    return;
  }
  if (action === 'page') { game.page = Math.max(0, Math.min(game.maxPage || 0, game.page + value)); return; }
  if (game.overlay) return;
  game.frozen = false;
  if (action === 'node') enterNode(value);
  else if (action === 'card' || action === 'keycard') {
    const combat = game.combat;
    if (game.screen !== 'combat' || combat.phase !== 'player') return;
    const card = combat.piles.hand[value];
    if (!card) return;
    if (cardCost(combat, card) > combat.energy) { notify('Not enough Ember. End your turn to rekindle.'); return; }
    combat.selected = combat.selected === value ? -1 : value;
    if (action === 'keycard' && combat.selected >= 0) {
      if (cardInfo(card).target === 'self') dispatch('target', 'player');
      else {
        const living = combat.enemies.filter(enemy => enemy.hp > 0);
        if (living.length === 1) dispatch('target', living[0].uid);
      }
    }
  } else if (action === 'target' && game.screen === 'combat') {
    if (playCard(game.combat, game.combat.selected, value, game.rng)) blip('hit');
    resolveCombat();
  } else if (action === 'endTurn' && game.screen === 'combat') {
    if (endTurn(game.combat)) blip();
  } else if (action === 'reward' && game.screen === 'reward') {
    if (value >= 0) run.deck.push({ ...game.offers[value] });
    finishLocation();
  } else if (action === 'buy' && game.screen === 'shop') {
    const price = 35 + cardInfo(game.offers[value]).cost * 10;
    if (run.gold < price) { notify('You need more gold for that card.'); return; }
    run.gold -= price;
    run.deck.push({ ...game.offers[value] });
    notify('A new spark for your deck.');
    finishLocation();
  } else if (action === 'leave' && ['shop', 'rest', 'event', 'treasure', 'upgrade'].includes(game.screen)) finishLocation();
  else if (action === 'heal' && game.screen === 'rest') {
    const amount = Math.ceil(run.player.maxHp * 0.3);
    run.player.hp = Math.min(run.player.maxHp, run.player.hp + amount);
    notify(`Restored ${amount} HP.`);
    finishLocation();
  } else if (action === 'upgradeMenu' && game.screen === 'rest') {
    game.screen = 'upgrade'; game.upgradeIndex = -1; game.page = 0;
  } else if (action === 'upgradeSelect' && game.screen === 'upgrade') game.upgradeIndex = value;
  else if (action === 'upgradeBack') game.upgradeIndex = -1;
  else if (action === 'upgrade' && game.screen === 'upgrade') {
    const card = run.deck[game.upgradeIndex];
    if (!card || !upgradeOptions(card).some(option => option.mode === value)) return;
    card.upgrade = value;
    notify(`${cardInfo(card).name} is ready.`);
    finishLocation();
  } else if (action === 'event' && game.screen === 'event') chooseEvent(value);
  else if (action === 'treasure' && game.screen === 'treasure') {
    if (game.treasure) run.relics.push(game.treasure);
    else run.gold += 25;
    finishLocation();
  }
}

game.run = freshRun();
applyShot(game, new URLSearchParams(location.search).get('shot'));
bindInput(canvas, game, dispatch);
let lastTime = 0;
function loop(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTime) / 1000 || 0);
  lastTime = timestamp;
  if (!game.frozen) game.time += dt;
  game.toastTime = Math.max(0, game.toastTime - dt);
  if (game.screen === 'combat' && !game.overlay && !game.frozen) {
    updateCombat(game.combat, dt, game.rng);
    resolveCombat();
  }
  render(ctx, game);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
