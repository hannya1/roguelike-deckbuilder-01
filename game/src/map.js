const TYPES = [['combat'], ['event', 'rest'], ['elite', 'shop'], ['treasure', 'rest'], ['boss']];
export const NODE_NAMES = { combat: 'Battle', elite: 'Elite', rest: 'Hearth', shop: 'Trader', event: 'Encounter', treasure: 'Relic', boss: 'Guardian' };
export const FLOOR_NAMES = ['The Cinder Roots', 'The Breathing Quarry', 'The Heartforge'];
export function generateMap(floor, rng) {
  let id = 0;
  const layers = TYPES.map((types, layer) => types.map((type, row) => ({
    id: id++, layer, row, type, visited: false,
    x: 190 + layer * 202,
    y: types.length === 1 ? 252 : 181 + row * 148,
    variant: Math.floor(rng() * 3),
  })));
  // Each fork rejoins the next layer, so every route can reach its guardian.
  const nodes = layers.flat();
  for (const node of nodes) node.next = layers[node.layer + 1]?.map(next => next.id) || [];
  return { floor, nodes, available: [nodes[0].id], current: null, completed: false };
}
export function finishNode(map, nodeId) {
  const node = map.nodes.find(item => item.id === nodeId);
  if (!node) return;
  node.visited = true;
  map.current = nodeId;
  map.available = [...node.next];
  if (node.type === 'boss') map.completed = true;
}
