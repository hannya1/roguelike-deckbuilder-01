import { COLORS as C, RELICS } from './config.js';
import { cardInfo, upgradeOptions } from './cards.js';
import { cardCost } from './combat.js';
import { deckCounts } from './deck.js';
import { intentLabel } from './enemies.js';
import { FLOOR_NAMES, NODE_NAMES } from './map.js';

let ctx, game;
const font = (size, weight = 400) => { ctx.font = `${weight} ${size}px system-ui, sans-serif`; };
function text(value, x, y, size = 16, color = C.ink, weight = 400, align = 'left') {
  font(size, weight); ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(String(value), x, y); ctx.textAlign = 'left';
}
function box(x, y, w, h, fill = C.panel, stroke = null, radius = 10) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, radius);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
}
function line(x, y, x2, y2, color, width = 1) {
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
}
function circle(x, y, r, fill, stroke = null, width = 2) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}
function polygon(points, fill, stroke = null, width = 2) {
  ctx.beginPath(); points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}
function glow(x, y, radius, color = '#ff8b3640') {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color); gradient.addColorStop(1, '#ff8b3600');
  ctx.fillStyle = gradient; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}
function hover(x, y, w, h) { return game.pointer.x >= x && game.pointer.x <= x + w && game.pointer.y >= y && game.pointer.y <= y + h; }
function region(x, y, w, h, action, value) { game.regions.push({ x, y, w, h, action, value }); }
function button(label, x, y, w, h, action, value, style = 'normal') {
  const active = hover(x, y, w, h);
  const gold = style === 'primary';
  box(x, y, w, h, gold ? (active ? '#ffdb94' : '#efb767') : active ? '#49322b' : '#302528', gold ? C.gold : '#85604c', 7);
  text(label, x + w / 2, y + h / 2 + 6, 17, gold ? '#241a19' : C.ink, 700, 'center');
  region(x, y, w, h, action, value);
}
function wrapped(value, x, y, maxWidth, size = 16, color = C.muted, lineHeight = 23, weight = 400) {
  font(size, weight);
  let count = 0;
  for (const paragraph of value.split('\n')) {
    let current = '';
    for (const word of paragraph.split(' ')) {
      const candidate = current ? current + ' ' + word : word;
      if (ctx.measureText(candidate).width > maxWidth && current) { text(current, x, y + count++ * lineHeight, size, color, weight); current = word; }
      else current = candidate;
    }
    if (current) text(current, x, y + count++ * lineHeight, size, color, weight);
  }
  return count * lineHeight;
}
function background() {
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, 1280, 480);
  const gradient = ctx.createLinearGradient(0, 0, 0, 480);
  gradient.addColorStop(0, '#171519'); gradient.addColorStop(0.6, '#2a1c1b'); gradient.addColorStop(1, '#171214');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1280, 480);
  for (let i = 0; i < 12; i++) {
    const x = i * 121 - 20;
    polygon([[x, 0], [x + 76, 0], [x + 95, 83 + i % 3 * 36], [x + 56, 143 + i % 4 * 23], [x + 17, 81]], '#20191c');
  }
  for (let i = 0; i < 18; i++) {
    const x = (i * 193 + 61) % 1280;
    const y = 90 + ((i * 79 - game.time * (3 + i % 3)) % 337 + 337) % 337;
    circle(x, y, i % 3 === 0 ? 1.7 : 1, i % 2 ? '#b36a4144' : '#ffb76566');
  }
  glow(645, 295, 450, '#dc5b2020');
  line(0, 479, 1280, 479, '#80513a', 2);
}
function glyph(type, x, y, size, color = C.gold) {
  ctx.save(); ctx.translate(x, y); ctx.scale(size / 30, size / 30); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (type === 'flame' || type === 'core') {
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.bezierCurveTo(8, -9, 20, -4, 15, 10); ctx.bezierCurveTo(8, 28, -16, 19, -16, 4); ctx.bezierCurveTo(-16, -5, -6, -9, -5, -16); ctx.lineTo(-2, -4); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
    polygon([[0, 0], [7, 12], [0, 16], [-5, 11]], '#392219');
  } else if (type === 'shield') {
    polygon([[-18, -19], [0, -24], [18, -19], [15, 5], [0, 22], [-15, 5]], '#263938', color, 2.3);
    line(0, -12, 0, 11, color, 2); line(-8, -1, 8, -1, color, 2);
  } else if (type === 'slash') {
    polygon([[-16, 19], [5, -15], [19, -25], [15, -8], [-11, 22]], color);
    line(-21, 10, -6, 24, color, 3); line(-17, 23, -24, 30, '#b47756', 5);
  } else if (type === 'lantern') {
    ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, -17, 8, Math.PI, 0); ctx.stroke();
    box(-14, -13, 28, 34, '#664023', color, 4); line(-17, -13, 17, -13, color, 3); line(-16, 21, 16, 21, color, 3);
    glyph('flame', 0, 5, 12, '#ffdb85');
  } else if (type === 'drop') {
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.bezierCurveTo(25, 5, 17, 21, 0, 21); ctx.bezierCurveTo(-17, 21, -25, 5, 0, -24); ctx.fillStyle = color; ctx.fill();
  } else {
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      line(Math.cos(angle) * 10, Math.sin(angle) * 10, Math.cos(angle) * 22, Math.sin(angle) * 22, color, i % 2 ? 2 : 4);
    }
    circle(0, 0, 6, color);
  }
  ctx.restore();
}
function hud() {
  const run = game.run;
  box(0, 0, 1280, 61, '#1c171b', null, 0);
  line(0, 61, 1280, 61, '#72503c');
  glyph('lantern', 28, 30, 19);
  text('EMBERDEEP', 54, 28, 20, C.gold, 800);
  text('D E L V E', 55, 47, 12, C.muted, 600);
  line(224, 15, 224, 47, '#5a3d33');
  text(`FLOOR ${run.floor} / 3`, 246, 27, 16, C.gold, 700);
  text(FLOOR_NAMES[run.floor - 1], 246, 48, 16, C.muted);
  text(`HP  ${run.player.hp}/${run.player.maxHp}`, 455, 27, 18, C.ink, 700);
  box(455, 38, 158, 7, '#392529', null, 3);
  box(455, 38, Math.max(1, 158 * run.player.hp / run.player.maxHp), 7, C.red, null, 3);
  circle(650, 30, 10, '#a87832', C.gold); text('G', 650, 35, 13, C.ink, 700, 'center');
  text(`${run.gold} gold`, 668, 37, 18, C.gold, 700);
  if (game.screen === 'combat') {
    const combat = game.combat;
    glyph('flame', 805, 31, 17, C.orange);
    text(`Ember ${combat.energy}/3`, 828, 37, 20, C.gold, 750);
  } else text('Keep a little light.', 803, 36, 16, C.muted);
  button(`Deck ${run.deck.length}  [D]`, 1010, 14, 133, 34, 'deck');
  button('Map  [M]', 1155, 14, 104, 34, 'map');
}
function heading(kicker, title, subtitle = '') {
  text(kicker.toUpperCase(), 40, 98, 14, C.gold, 700);
  text(title, 40, 135, 30, C.ink, 750);
  if (subtitle) text(subtitle, 40, 161, 17, C.muted);
}
function health(unit, x, y, width = 140) {
  box(x - width / 2, y, width, 9, '#170f13', '#654037', 4);
  if (unit.hp > 0) box(x - width / 2, y, Math.max(2, width * unit.hp / unit.maxHp), 9, unit.kind ? '#d4825d' : '#eaa57c', null, 4);
  text(`${unit.hp}/${unit.maxHp} HP`, x, y + 29, 17, C.ink, 700, 'center');
  if (unit.block) {
    box(x + width / 2 + 7, y - 8, 87, 28, '#243d3a', '#83cdbb', 6);
    text(`Block ${unit.block}`, x + width / 2 + 50, y + 12, 16, C.teal, 700, 'center');
  }
}
function status(unit, x, y) {
  const items = [];
  if (unit.burn) items.push({ label: `Burn ${unit.burn}`, color: C.orange });
  if (unit.weak) items.push({ label: `Weak ${unit.weak}`, color: C.violet });
  if (unit.vulnerable) items.push({ label: `Vuln ${unit.vulnerable}`, color: C.red });
  if (unit.strength) items.push({ label: `Str ${unit.strength}`, color: C.gold });
  let offset = x - items.reduce((sum, item) => sum + item.label.length * 8.5 + 16, 0) / 2;
  for (const item of items) {
    const w = item.label.length * 8.5 + 12;
    box(offset, y, w, 23, '#21191b', item.color, 4);
    text(item.label, offset + w / 2, y + 17, 15, item.color, 650, 'center');
    offset += w + 4;
  }
}
function wren(x, y, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  glow(38, -9, 65, '#ffa74240');
  ctx.fillStyle = '#100e12'; ctx.beginPath(); ctx.ellipse(0, 65, 56, 9, 0, 0, Math.PI * 2); ctx.fill();
  polygon([[-25, 20], [-29, 61], [-12, 64], [-6, 30]], '#292c30', '#967762');
  polygon([[0, 22], [8, 62], [25, 62], [20, 20]], '#292c30', '#967762');
  polygon([[-20, -29], [-41, 45], [1, 35], [25, 49], [16, -30]], '#8f4933', '#d28a53', 2);
  polygon([[-21, -23], [0, -8], [18, -24], [10, -42], [-10, -43]], '#ce8d54');
  circle(-1, -43, 24, '#514136', '#d19c69');
  polygon([[-23, -44], [-17, -64], [9, -70], [22, -49], [5, -53]], '#28252b', '#947557');
  box(-14, -45, 29, 15, '#241e21', null, 6);
  line(1, -39, 10, -39, '#ffdc99', 3);
  line(15, -15, 35, -2, '#bd7950', 11); line(-24, -12, -38, 7, '#bd7950', 10);
  glyph('lantern', 40, 7, 25);
  line(-38, 7, -50, -18, '#dda66b', 4);
  ctx.restore();
}
function monster(enemy, x, y) {
  ctx.save(); ctx.translate(x, y);
  ctx.scale(enemy.kind === 'king' ? 0.66 : 0.9, enemy.kind === 'king' ? 0.66 : 0.9);
  const dead = enemy.hp <= 0;
  if (dead) ctx.globalAlpha = 0.2;
  ctx.fillStyle = '#100e12'; ctx.beginPath(); ctx.ellipse(0, 55, enemy.kind === 'king' ? 77 : 57, 9, 0, 0, Math.PI * 2); ctx.fill();
  const kind = enemy.kind;
  if (kind === 'mite') {
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) { line(side * 20, 9 + i * 8, side * (41 + i * 4), 5 + i * 15, '#bc6c49', 4); }
    polygon([[-35, 21], [-30, -11], [-7, -29], [23, -19], [34, 17], [15, 39], [-16, 40]], '#6c3a32', '#cb7952', 2);
    polygon([[-20, -6], [-4, -15], [17, -5], [8, 19], [-13, 21]], '#af5333');
    circle(-10, -2, 4, C.gold); circle(11, -2, 4, C.gold);
    line(-9, 22, -4, 34, C.ink, 3); line(8, 22, 4, 34, C.ink, 3);
  } else if (kind === 'hound') {
    polygon([[-48, 4], [-29, -19], [20, -15], [49, 1], [33, 26], [-23, 28]], '#6a4137', '#b97e58');
    polygon([[-42, 16], [-44, 53], [-28, 53], [-19, 24]], '#513531', '#b97e58');
    polygon([[16, 18], [29, 52], [44, 52], [33, 11]], '#513531', '#b97e58');
    polygon([[11, -12], [19, -47], [30, -31], [50, -46], [59, -13], [47, 9], [25, 9]], '#7b4939', '#db9460');
    polygon([[30, -12], [62, -10], [57, 4], [35, 6]], '#37262a');
    circle(40, -21, 4, C.gold); line(-46, 4, -62, -23, '#b36d48', 7);
    for (let i = 0; i < 4; i++) polygon([[-28 + i * 12, -12], [-22 + i * 12, -34], [-14 + i * 12, -12]], '#ce6e3b');
  } else if (kind === 'imp') {
    polygon([[-26, -10], [-39, 37], [0, 50], [31, 30], [21, -12]], '#4d3a4b', '#a9849c');
    circle(0, -20, 27, '#6b4f60', '#bc8da2');
    polygon([[-24, -27], [-38, -55], [-5, -39]], '#b47c6a');
    polygon([[20, -27], [31, -57], [5, -39]], '#b47c6a');
    line(-16, -23, -5, -18, C.gold, 4); line(7, -18, 17, -24, C.gold, 4);
    line(-29, 3, -48, 22, '#a37b85', 8); line(27, 2, 47, -10, '#a37b85', 8);
    circle(48, -14, 12, '#4d344a', '#cc9fc2'); glyph('spark', 48, -14, 10, C.violet);
  } else if (kind === 'golem') {
    polygon([[-39, -31], [-51, 26], [-29, 45], [27, 44], [48, 20], [34, -37]], '#605451', '#b89b7f', 3);
    box(-29, -61, 55, 42, '#6e6158', '#c3a386', 7);
    box(-51, 4, 25, 47, '#514745', '#aa8b74', 5); box(30, 0, 28, 46, '#514745', '#aa8b74', 5);
    line(-16, -40, -3, -40, C.orange, 4); line(8, -40, 19, -40, C.orange, 4);
    polygon([[-10, -11], [9, -9], [16, 10], [0, 23], [-18, 10]], '#b85c35'); glyph('flame', 0, 4, 13);
  } else if (kind === 'wurm') {
    ctx.beginPath(); ctx.moveTo(-48, 43); ctx.bezierCurveTo(39, 68, -4, -8, 29, -31); ctx.strokeStyle = '#aa5537'; ctx.lineWidth = 49; ctx.stroke();
    ctx.strokeStyle = '#d38952'; ctx.lineWidth = 2; ctx.stroke();
    for (let i = 0; i < 4; i++) line(-35 + i * 14, 28 - i * 8, -22 + i * 14, 58 - i * 15, '#6b342c', 6);
    polygon([[4, -28], [11, -59], [46, -62], [65, -35], [49, -11], [19, -5]], '#803e30', '#dd9b5e');
    circle(24, -42, 5, C.gold); circle(45, -41, 5, C.gold);
    polygon([[18, -18], [56, -25], [42, -6]], '#21161a');
    for (let i = 0; i < 3; i++) line(23 + i * 10, -20, 27 + i * 10, -10, C.ink, 3);
  } else if (kind === 'king') {
    glow(0, -7, 110, '#f384352b');
    polygon([[-28, -43], [-66, 50], [-35, 42], [-12, 61], [7, 42], [43, 58], [62, 49], [30, -45]], '#3c3036', '#ba8557', 3);
    polygon([[-31, -30], [0, -4], [30, -30], [16, 19], [-13, 21]], '#6d493a', '#a77350');
    circle(0, -54, 26, '#332830', '#d4ad78', 2);
    polygon([[-26, -64], [-32, -94], [-13, -79], [0, -100], [11, -79], [31, -91], [25, -61]], '#926733', C.gold, 2);
    polygon([[-15, -56], [-5, -61], [-8, -47], [-16, -46]], C.gold);
    polygon([[5, -60], [16, -55], [16, -46], [8, -47]], C.gold);
    line(-7, -34, 7, -34, '#ce9766', 2);
    line(-31, -23, -60, 8, '#9b775a', 10); line(31, -22, 64, -6, '#9b775a', 10);
    line(67, -61, 67, 51, '#c6a172', 5); glyph('core', 67, -66, 22, C.orange);
  }
  ctx.restore();
}
function card(card, x, y, w = 156, h = 178, options = {}) {
  const info = cardInfo(card);
  const accent = info.type === 'attack' ? C.orange : info.type === 'power' ? C.violet : C.teal;
  ctx.save();
  if (options.dim) ctx.globalAlpha = 0.55;
  ctx.shadowColor = options.selected ? '#ffb25466' : '#00000066'; ctx.shadowBlur = options.selected ? 20 : 8; ctx.shadowOffsetY = 4;
  box(x, y, w, h, '#2b2327', options.selected ? C.gold : accent, 9);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  box(x + 5, y + 5, w - 10, 47, '#382a2b', null, 6);
  wrapped(info.name, x + 11, y + 23, w - 47, 20, C.ink, 22, 750);
  circle(x + w - 19, y + 22, 14, '#251b1d', accent);
  text(options.cost ?? info.cost, x + w - 19, y + 29, 20, C.ink, 800, 'center');
  glow(x + w / 2, y + 77, 46, info.type === 'skill' ? '#78b4a018' : '#f68a3c20');
  line(x + 12, y + 78, x + w / 2 - 25, y + 78, '#634439');
  line(x + w / 2 + 25, y + 78, x + w - 12, y + 78, '#634439');
  glyph(info.glyph, x + w / 2, y + 75, 21, accent);
  text(info.type.toUpperCase(), x + w / 2, y + 107, 11, accent, 750, 'center');
  wrapped(info.description, x + 11, y + 128, w - 20, 16, C.ink, 19);
  if (options.key) { box(x + 5, y + h - 22, 21, 18, '#151217', '#86634c', 3); text(options.key, x + 15, y + h - 8, 12, C.gold, 700, 'center'); }
  ctx.restore();
}
function battle() {
  const combat = game.combat;
  const selected = combat.piles.hand[combat.selected];
  const targetType = selected ? cardInfo(selected).target : null;
  const boss = combat.enemies.some(enemy => enemy.kind === 'king');
  text(boss ? 'THE LAST LIGHT' : `ENCOUNTER  /  TURN ${combat.turn}`, 23, 88, 13, C.gold, 750);
  text(boss ? 'Relight the Heartforge.' : combat.phase === 'enemies' ? 'The deep takes its turn…' : targetType === 'enemy' ? 'Choose an enemy.' : targetType === 'self' ? 'Choose Wren.' : 'Your light. Your move.', 23, 111, 18, C.ink, 600);
  const relics = game.run.relics;
  relics.forEach((id, index) => {
    const x = 445 + index * 190;
    text(`${RELICS[id].icon} ${RELICS[id].name}`, x, 88, 16, C.gold, 600);
    if (hover(x - 6, 69, 165, 28)) game.tooltip = RELICS[id].text;
  });
  // The silhouette and piles sit above the hand, leaving the entire hand legible.
  line(160, 251, 1210, 251, '#66402d', 2);
  for (let i = 0; i < 16; i++) line(175 + i * 65, 253, 190 + i * 65, 260, '#48302a');
  ctx.save();
  if (combat.shake > 0 && !game.frozen) ctx.translate(Math.sin(game.time * 80) * combat.shake * 19, Math.cos(game.time * 97) * combat.shake * 9);
  if (targetType === 'self') { glow(313, 180, 92, '#83cdbb33'); box(241, 113, 145, 151, '#83cdbb07', C.teal, 12); }
  wren(308, 178, 0.88);
  text('WREN', 305, 114, 16, C.ink, 750, 'center');
  health(combat.player, 308, 238, 135);
  status(combat.player, 308, 272);
  region(238, 112, 150, 168, 'target', 'player');
  const positions = enemyPositions(combat);
  combat.enemies.forEach((enemy, index) => {
    const x = positions[index];
    if (enemy.hp <= 0) { text('Extinguished', x, 228, 14, '#ac8878', 500, 'center'); return; }
    if (targetType === 'enemy') {
      glow(x, 193, 83, '#ffad5c20');
      box(x - 78, 135, 156, 108, '#ff995505', hover(x - 90, 99, 180, 180) ? C.gold : '#9a663d', 10);
    }
    const intent = intentLabel(enemy);
    const color = enemy.intent.type === 'attack' ? '#ffb38c' : enemy.intent.type === 'block' ? C.teal : C.violet;
    font(20, 700); const iw = Math.max(133, ctx.measureText(intent).width + 32);
    box(x - iw / 2, 93, iw, 32, '#2d2226', color, 7);
    text(intent, x, 116, 20, color, 750, 'center');
    monster(enemy, x, enemy.kind === 'king' ? 191 : 176);
    text(enemy.name, x, 231, 17, C.ink, 700, 'center');
    health(enemy, x, 238, 140);
    status(enemy, x, 272);
    region(x - 90, 98, 180, 186, 'target', enemy.uid);
  });
  for (const entry of combat.floats) {
    const x = entry.target === 'player' ? 308 : positions[combat.enemies.findIndex(enemy => enemy.uid === entry.target)];
    if (x === undefined) continue;
    ctx.globalAlpha = Math.min(1, entry.life * 2);
    text(entry.text, x, 175 - (1.1 - entry.life) * 48, 25, entry.color, 800, 'center');
  }
  ctx.restore();
  box(0, 307, 1280, 173, '#171317ed', null, 0);
  line(0, 307, 1280, 307, '#694331');
  for (let i = 2; i >= 0; i--) box(28 + i * 3, 162 - i * 3, 88, 72, '#30262a', '#86593d', 6);
  glyph('lantern', 74, 190, 19, C.orange);
  text(`Draw ${combat.piles.draw.length}`, 73, 221, 16, C.ink, 700, 'center');
  text(`Discard ${combat.piles.discard.length}`, 24, 259, 16, C.muted, 650);
  button('View deck [D]', 20, 326, 150, 35, 'deck');
  text(`${game.run.deck.length} cards in deck`, 24, 386, 16, C.ink, 600);
  text(`Exhausted ${combat.piles.exhaust.length}`, 24, 410, 16, C.muted);
  text('Card → target', 24, 435, 16, C.gold, 600);
  text('M · map    Esc · cancel', 24, 453, 12, C.muted);
  const count = combat.piles.hand.length;
  const width = 156;
  const step = count <= 5 ? 173 : 852 / Math.max(1, count - 1) - 16;
  const totalWidth = width + Math.max(0, count - 1) * step;
  const startX = 202 + (848 - totalWidth) / 2;
  const cards = combat.piles.hand.map((item, index) => {
    const x = startX + index * step;
    const y = 296 + Math.abs(index - (count - 1) / 2) * 2;
    return { item, index, x, y };
  });
  const hovered = [...cards].reverse().find(item => hover(item.x, item.y - 12, width, 180));
  function paint(item, lifted = false) {
    const y = item.y - (lifted ? 14 : 0) - (combat.selected === item.index ? 8 : 0);
    card(item.item, item.x, y, width, 177, { selected: combat.selected === item.index, key: item.index + 1, cost: cardCost(combat, item.item), dim: cardCost(combat, item.item) > combat.energy });
    if (combat.phase === 'player') region(item.x, y, width, 177, 'card', item.index);
  }
  cards.forEach(item => { if (item !== hovered) paint(item); });
  if (hovered) paint(hovered, true);
  if (!count) text(combat.phase === 'player' ? 'Your hand is empty. Rekindle your Ember.' : 'The deep is moving…', 630, 394, 20, C.muted, 500, 'center');
  box(1090, 320, 170, 147, '#221b20', '#654432', 9);
  text(combat.phase === 'player' ? 'YOUR TURN' : 'ENEMY TURN', 1175, 346, 13, C.gold, 750, 'center');
  if (combat.phase === 'player') button('End Turn  →', 1101, 364, 148, 43, 'endTurn', null, 'primary');
  else text('Acting…', 1175, 392, 20, C.muted, 650, 'center');
  text('Space / Enter', 1175, 430, 14, C.muted, 500, 'center');
  text('1–9 · choose card', 1175, 451, 13, C.muted, 500, 'center');
}
function enemyPositions(combat) {
  const count = combat.enemies.length;
  return count === 1 ? [850] : count === 2 ? [740, 1010] : count === 3 ? [665, 877, 1090] : [570, 760, 950, 1140];
}
function mapView(overlay = false) {
  const run = game.run;
  const map = run.map;
  heading('The descent', FLOOR_NAMES[run.floor - 1]);
  text(`DEPTH  0${run.floor}`, 1225, 103, 16, C.gold, 700, 'right');
  const nodes = map.nodes;
  for (const node of nodes) for (const nextId of node.next) {
    const next = nodes.find(item => item.id === nextId);
    const visited = node.visited && next.visited;
    line(node.x, node.y, next.x, next.y, visited ? '#d6a565' : '#624739', visited ? 3 : 2);
  }
  for (const node of nodes) {
    const available = map.available.includes(node.id) && !overlay;
    const current = map.current === node.id;
    const active = available && hover(node.x - 43, node.y - 43, 86, 109);
    if (available || current) glow(node.x, node.y, 60, available ? '#ffae4940' : '#83cdbb20');
    circle(node.x, node.y, 35, node.visited ? '#47392b' : '#261e22', active ? '#fff1cc' : available ? C.gold : node.visited ? C.teal : '#836147', available ? 3 : 2);
    if (node.type === 'boss') {
      polygon([[node.x - 15, node.y + 11], [node.x - 21, node.y - 14], [node.x - 8, node.y - 5], [node.x, node.y - 20], [node.x + 9, node.y - 5], [node.x + 21, node.y - 14], [node.x + 15, node.y + 11]], '#926333', C.gold);
    } else {
      const icons = { combat: 'slash', elite: 'flame', rest: 'lantern', shop: 'core', event: 'spark', treasure: 'shield' };
      glyph(icons[node.type], node.x, node.y, 19, node.visited ? C.teal : available ? C.gold : '#d2a77d');
    }
    const label = node.type === 'boss' && run.floor === 3 ? 'Hollow King' : NODE_NAMES[node.type];
    text(label, node.x, node.y + 59, 17, available ? C.ink : C.muted, 700, 'center');
    if (node.visited) text(current ? 'YOU ARE HERE' : 'CLEARED', node.x, node.y + 78, 11, C.teal, 700, 'center');
    if (node.type === 'boss') text(run.floor === 3 ? 'RUN’S END' : `TO FLOOR ${run.floor + 1}`, node.x, node.y + 80, 12, C.gold, 750, 'center');
    if (available) region(node.x - 43, node.y - 43, 86, 109, 'node', node.id);
  }
  if (run.floor < 3) {
    ctx.setLineDash([4, 6]); line(1043, 252, 1113, 252, '#785640', 2); ctx.setLineDash([]);
    circle(1170, 252, 40, '#251c20', '#a87945');
    text('III', 1170, 261, 25, C.gold, 700, 'center');
    text('Hollow King', 1170, 315, 17, C.ink, 700, 'center');
    text('RUN’S END', 1170, 339, 12, C.gold, 750, 'center');
  }
  line(40, 418, 1238, 418, '#61412f');
  text(overlay ? 'Close this chart to return to your encounter.' : '✦  Choose a glowing waypoint. Every path leads deeper.', 40, 448, 16, C.muted);
  text(`Deck ${run.deck.length}   ·   Relics ${run.relics.length}   ·   Seed ${game.seed}`, 1237, 448, 15, C.muted, 500, 'right');
}
function title() {
  glow(947, 241, 290, '#f58a3338');
  for (let i = 0; i < 7; i++) {
    ctx.beginPath(); ctx.ellipse(954, 315, 71 + i * 26, 122 + i * 15, 0, Math.PI, Math.PI * 2); ctx.strokeStyle = i % 2 ? '#624232' : '#402d29'; ctx.lineWidth = 16; ctx.stroke();
  }
  line(732, 343, 1174, 343, '#c98b46', 3);
  polygon([[902, 343], [925, 302], [989, 302], [1012, 343]], '#453029', '#ab7043');
  glyph('core', 956, 264, 52);
  text('A LAMP-KEEPER’S DESCENT', 70, 91, 16, C.gold, 700);
  text('EMBERDEEP', 64, 181, 74, '#ffe5ae', 850);
  text('D E L V E', 69, 239, 46, C.orange, 600);
  wrapped('The living mountain has swallowed the sun.\nCarry a little fire. Relight the Heartforge.', 72, 286, 640, 20, C.muted, 29);
  button('Begin the descent   →', 72, 363, 310, 53, 'start', null, 'primary');
  text('or press any key', 404, 396, 16, C.muted);
  wren(809, 306, 1.45);
  text('BUILD YOUR DECK', 72, 453, 12, C.gold, 700);
  text('FEED THE FLAME', 270, 453, 12, C.gold, 700);
  text('OUTWIT THE DEEP', 457, 453, 12, C.gold, 700);
  text('3 FLOORS  /  ONE LAST LIGHT', 1228, 451, 12, C.muted, 600, 'right');
}
function cardOffers(shop = false) {
  heading(shop ? 'The Brass Trader' : 'The embers settle', shop ? 'A spark for the road.' : 'Take what the deep has taught you.', shop ? 'Buy one card, or keep your gold for another day.' : `+${game.rewardGold} gold collected. Choose one card for your deck.`);
  game.offers.forEach((item, index) => {
    const x = 300 + index * 235;
    card(item, x, 186, 175, 193);
    const price = 35 + cardInfo(item).cost * 10;
    button(shop ? `Buy · ${price} gold` : 'Choose card', x, 394, 175, 40, shop ? 'buy' : 'reward', index, shop && game.run.gold < price ? 'normal' : 'primary');
  });
  button(shop ? 'Leave shop' : 'Skip reward', 1082, 394, 158, 40, shop ? 'leave' : 'reward', -1);
  glyph(shop ? 'core' : 'lantern', 123, 283, 59, shop ? C.gold : C.orange);
  wrapped(shop ? 'Every coin carries a little warmth.' : 'A stronger deck begins with a choice.', 40, 379, 188, 18, C.muted, 26);
}
function rest() {
  heading('A quiet hearth', 'Even a flame needs tending.', 'Choose one: restore your strength, or temper a card.');
  glow(270, 313, 140, '#ff942b30');
  for (let i = 0; i < 5; i++) polygon([[161 + i * 37, 370], [176 + i * 37, 347 - i % 2 * 8], [202 + i * 37, 367]], '#6f5140', '#ad805b');
  line(203, 346, 319, 360, '#ab6b3c', 12); line(215, 366, 303, 343, '#97613e', 12);
  glyph('flame', 264, 300, 64);
  box(468, 200, 338, 197, '#2b2224', '#8b5f42');
  text('Rest by the fire', 492, 239, 24, C.ink, 700);
  wrapped('Heal 30% of your maximum HP.\nThe warmth asks nothing in return.', 492, 277, 290, 17, C.muted, 26);
  button(`Heal ${Math.ceil(game.run.player.maxHp * 0.3)} HP`, 492, 339, 289, 40, 'heal', null, 'primary');
  box(834, 200, 386, 197, '#2b2224', '#8b5f42');
  text('Temper a card', 858, 239, 24, C.ink, 700);
  wrapped('Add +3 damage or Block,\nor reduce a card’s Ember cost by 1.', 858, 277, 337, 17, C.muted, 26);
  button('Choose a card to upgrade', 858, 339, 337, 40, 'upgradeMenu', null, 'primary');
  button('Leave hearth', 1040, 428, 180, 34, 'leave');
}
const EVENTS = [
  { title: 'The Glass Well', story: 'A well of liquid amber reflects a sky you no longer remember. A voice offers to trade the warmth in your veins for the flame beneath the glass.', choices: [['Catch the glass flame', 'Lose 7 HP. Gain Bellows.'], ['Drink the reflection', 'Pay up to 20 gold. Heal 12 HP.']] },
  { title: 'Debt of the Deep', story: 'A stone clerk counts coins with too many fingers. “A loan,” it whispers, “paid back in courage.” Beneath its desk, a healing ember waits in a jar.', choices: [['Borrow its courage', 'Gain 45 gold. Next battle: 2 Weak.'], ['Break the ember jar', 'Lose 8 HP. Gain Hearth Mend.']] },
  { title: 'The Listening Door', story: 'A door with no handle asks for a memory. Your oldest swordstroke flickers in the grain. A coin purse hangs from a nail that glows red hot.', choices: [['Give up a swordstroke', 'Lose 12 HP. Remove one Ember Slash.'], ['Take the hot coin purse', 'Gain 24 gold. Next battle: 2 Burn.']] },
];
function eventView() {
  const event = EVENTS[game.node.variant];
  heading('A voice in the dark', event.title);
  glyph('spark', 163, 267, 74, C.violet);
  wrapped(event.story, 309, 203, 825, 21, C.ink, 31);
  event.choices.forEach(([title, description], index) => {
    const x = 309 + index * 452;
    const active = hover(x, 330, 426, 89);
    box(x, 330, 426, 89, active ? '#48312c' : '#2e2328', active ? C.gold : '#98704b');
    text(title, x + 20, 363, 21, C.gold, 700);
    text(description, x + 20, 395, 16, C.ink);
    region(x, 330, 426, 89, 'event', index);
  });
  button('Walk away', 1050, 437, 190, 30, 'leave');
}
function treasure() {
  const relic = RELICS[game.treasure];
  heading('A gift from the forgotten', 'Something still remembers the light.', 'A relic is yours for the rest of this descent.');
  glow(391, 284, 140, '#ffc87035');
  circle(391, 284, 85, '#342623', '#b08450', 2);
  glyph(game.treasure === 'lantern' ? 'lantern' : game.treasure === 'whetstone' ? 'slash' : 'core', 391, 284, 53);
  text(relic?.name || 'A cache of old gold', 543, 251, 32, C.gold, 750);
  wrapped(relic?.text || 'Gain 25 gold. Your relic collection is complete.', 543, 292, 571, 21, C.ink, 30);
  button('Carry it onward   →', 543, 350, 300, 46, 'treasure', null, 'primary');
}
function pagination(total, x = 542, y = 421) {
  game.maxPage = Math.max(0, Math.ceil(total / 12) - 1);
  game.page = Math.min(game.page, game.maxPage);
  if (!game.maxPage) return;
  button('‹', x, y, 42, 31, 'page', -1);
  text(`${game.page + 1} / ${game.maxPage + 1}`, x + 91, y + 23, 16, C.muted, 600, 'center');
  button('›', x + 139, y, 42, 31, 'page', 1);
}
function upgradeView() {
  heading('Temper a card', 'A little stronger. A little brighter.', 'Each card can be tempered once. Choose its improvement.');
  if (game.upgradeIndex >= 0) {
    const chosen = game.run.deck[game.upgradeIndex];
    card(chosen, 300, 205, 175, 193);
    const options = upgradeOptions(chosen);
    options.forEach((option, index) => button(option.label, 548, 239 + index * 71, 360, 49, 'upgrade', option.mode, 'primary'));
    button('Choose another card', 548, 400, 360, 37, 'upgradeBack');
    return;
  }
  const eligible = game.run.deck.map((item, index) => ({ card: item, index })).filter(item => upgradeOptions(item.card).length);
  game.maxPage = Math.max(0, Math.ceil(eligible.length / 12) - 1);
  eligible.slice(game.page * 12, game.page * 12 + 12).forEach((item, i) => {
    const x = 166 + Math.floor(i / 6) * 484;
    const y = 182 + i % 6 * 39;
    button(`${cardInfo(item.card).name}    →`, x, y, 453, 32, 'upgradeSelect', item.index);
  });
  if (!eligible.length) text('Every card is already tempered. Your fire is ready.', 640, 290, 23, C.gold, 650, 'center');
  pagination(eligible.length);
  button('Leave hearth', 1030, 427, 200, 35, 'leave');
}
function outcome(victory) {
  const run = game.run;
  glow(988, 260, 235, victory ? '#ffc24738' : '#c15c3930');
  glyph(victory ? 'lantern' : 'flame', 998, 242, 104, victory ? C.gold : '#996d5a');
  text(victory ? 'THE HEARTFORGE BURNS AGAIN' : 'THE LANTERN GROWS QUIET', 60, 116, 15, C.gold, 700);
  text(victory ? 'You brought back the dawn.' : 'A light worth carrying.', 57, 176, 44, C.ink, 800);
  wrapped(victory ? 'Wren sets the lamp into the heart of the mountain.\nAbove, for the first time in an age, a warm wind rises.' : 'The deep keeps your footsteps, but it cannot keep your fire.\nA new path waits beneath the ashes.', 60, 220, 840, 20, C.muted, 30);
  const played = run.cardsPlayed + (game.combat && !game.combat.resolved ? game.combat.played : 0);
  const score = run.floor + run.kills + played;
  [['SCORE', score], ['FLOOR REACHED', run.floor], ['ENEMIES BEATEN', run.kills], ['CARDS PLAYED', played]].forEach(([label, value], i) => {
    const x = 60 + i * 198;
    text(label, x, 315, 13, C.gold, 700);
    text(value, x, 355, 32, C.ink, 800);
  });
  button('Light another lantern   →', 60, 397, 331, 49, 'restart', null, 'primary');
  text(`Seed ${game.seed}`, 415, 429, 16, C.muted);
}
function deckOverlay() {
  box(135, 77, 1010, 386, '#211b21', '#b08353', 12);
  text('YOUR DECK', 163, 111, 15, C.gold, 750);
  text(`${game.run.deck.length} sparks for the descent`, 163, 143, 25, C.ink, 750);
  text('Cards return after combat. Powers last one combat.', 163, 170, 16, C.muted);
  const entries = deckCounts(game.run.deck);
  game.maxPage = Math.max(0, Math.ceil(entries.length / 12) - 1);
  game.page = Math.min(game.page, game.maxPage);
  entries.slice(game.page * 12, game.page * 12 + 12).forEach((entry, i) => {
    const x = 163 + Math.floor(i / 6) * 486;
    const y = 188 + i % 6 * 35;
    const info = cardInfo(entry.card);
    const accent = info.type === 'attack' ? C.orange : info.type === 'skill' ? C.teal : C.violet;
    box(x, y, 467, 29, '#30262b', '#5f463d', 4);
    text(`${entry.count}×`, x + 12, y + 21, 18, C.gold, 750);
    text(info.name, x + 54, y + 21, 20, C.ink, 650);
    text(`${info.cost} Ember`, x + 449, y + 21, 16, accent, 600, 'right');
    if (hover(x, y, 467, 29)) game.tooltip = info.description.replaceAll('\n', ' ');
  });
  pagination(entries.length, 548, 421);
  button('Close  [Esc]', 951, 101, 163, 37, 'close');
  if (!game.maxPage) text('D / Esc to return   ·   Hover a card for its effect', 163, 437, 15, C.muted);
}
export function render(context, state) {
  ctx = context; game = state; game.regions = []; game.tooltip = '';
  ctx.clearRect(0, 0, 1280, 480);
  background();
  if (game.screen === 'title') title();
  else {
    hud();
    if (game.screen === 'map') mapView();
    else if (game.screen === 'combat') battle();
    else if (game.screen === 'reward') cardOffers();
    else if (game.screen === 'shop') cardOffers(true);
    else if (game.screen === 'rest') rest();
    else if (game.screen === 'upgrade') upgradeView();
    else if (game.screen === 'event') eventView();
    else if (game.screen === 'treasure') treasure();
    else if (game.screen === 'victory' || game.screen === 'defeat') outcome(game.screen === 'victory');
  }
  if (game.overlay) {
    box(0, 61, 1280, 419, '#100c13d9', null, 0);
    game.regions = [];
    if (game.overlay === 'deck') deckOverlay();
    else {
      box(10, 67, 1260, 402, '#211a20', '#926c49', 10);
      mapView(true);
      button('Return  [Esc]', 1034, 75, 200, 36, 'close');
    }
  }
  if (game.tooltip) {
    font(16); const width = Math.min(840, ctx.measureText(game.tooltip).width + 30);
    const x = Math.min(1260 - width, Math.max(20, game.pointer.x - width / 2));
    const y = Math.min(440, Math.max(64, game.pointer.y + 20));
    box(x, y, width, 32, '#100e15', C.gold, 5);
    text(game.tooltip, x + 15, y + 22, 16, C.ink);
  }
  if (game.toastTime > 0) {
    font(18, 650); const width = ctx.measureText(game.toast).width + 40;
    box(640 - width / 2, 69, width, 37, '#171317f5', C.gold, 8);
    text(game.toast, 640, 94, 18, C.gold, 650, 'center');
  }
}
