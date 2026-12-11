export function bindInput(canvas, game, dispatch) {
  function position(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * canvas.width / rect.width, y: (event.clientY - rect.top) * canvas.height / rect.height };
  }
  const regionAt = point => [...game.regions].reverse().find(region => point.x >= region.x && point.x <= region.x + region.w && point.y >= region.y && point.y <= region.y + region.h);
  canvas.addEventListener('pointermove', event => {
    game.pointer = position(event);
    canvas.style.cursor = regionAt(game.pointer) ? 'pointer' : 'default';
  });
  canvas.addEventListener('pointerleave', () => { game.pointer = { x: -1, y: -1 }; });
  canvas.addEventListener('pointerdown', event => {
    event.preventDefault();
    canvas.focus();
    const point = position(event);
    game.pointer = point;
    const region = regionAt(point);
    if (region) dispatch(region.action, region.value);
    else if (game.screen === 'title') dispatch('start');
  });
  window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    const key = event.key.toLowerCase();
    if ([' ', 'enter', 'escape', 'm', 'd', 'arrowleft', 'arrowright'].includes(key) || /^[1-9]$/.test(key)) event.preventDefault();
    if (game.screen === 'title') { dispatch('start'); return; }
    if (key === 'escape') dispatch('close');
    else if (key === 'd') dispatch('deck');
    else if (key === 'm') dispatch('map');
    else if (game.overlay) {
      if (key === 'arrowleft') dispatch('page', -1);
      if (key === 'arrowright') dispatch('page', 1);
    } else if (/^[1-9]$/.test(key)) dispatch('keycard', Number(key) - 1);
    else if (key === ' ' || key === 'enter') dispatch('endTurn');
  });
}
