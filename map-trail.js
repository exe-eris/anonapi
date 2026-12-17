(() => {
  const allowed = matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)');
  const trail = document.createElement('div');
  trail.className = 'map-trail';
  trail.setAttribute('aria-hidden', 'true');
  document.body.prepend(trail);
  let last;
  let carry = 0;
  document.addEventListener('pointerleave', () => { last = null; });
  addEventListener('pointermove', event => {
    if (!allowed.matches || event.pointerType === 'touch' ||
        event.target.closest?.('.panel, .sea')) {
      last = null;
      return;
    }
    const x = event.clientX, y = event.clientY;
    if (!last) {
      last = {x, y};
      carry = 0;
      return;
    }
    const dx = x - last.x, dy = y - last.y;
    const length = Math.hypot(dx, dy);
    const spacing = 16;
    for (let step = spacing - carry; step <= length; step += spacing) {
      const dash = document.createElement('i');
      dash.style.left = (last.x + dx * step / length) + 'px';
      dash.style.top = (last.y + dy * step / length) + 'px';
      dash.style.transform = 'translate(-50%, -50%) rotate(' + Math.atan2(dy, dx) + 'rad)';
      trail.append(dash);
      setTimeout(() => dash.remove(), 2600);
    }
    carry = (carry + length) % spacing;
    last = {x, y};
  }, {passive:true});
})();
