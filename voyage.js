(() => {
  const intro = document.querySelector('.voyage');
  const ship = intro.querySelector('.voyage-float');
  const image = ship.querySelector('img');
  const label = ship.querySelector('output');
  const reveal = intro.getAnimations().find(a => a.animationName === 'reveal-home');
  if (!reveal) return;
  const duration = reveal.effect.getTiming().delay - 120;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const layers = Array.from(intro.querySelectorAll('canvas'), c => c.getContext('2d'));
  const log = intro.querySelector('.voyage-lines');
  const tasks = [
    'Connecting to Tor', 'Starting Snowflake', 'Polling broker',
    'Matching volunteer proxy', 'Negotiating WebRTC', 'DTLS handshake',
    'Connecting to bridge', 'Verifying bridge identity', 'Fetching consensus',
    'Checking relay signatures', 'Building Tor circuit', 'ntor handshake',
    'Fetching v3 descriptor', 'Opening rendezvous', 'Onion handshake',
    'Preparing interface', 'Loading assets', 'Loading DeepSeek 1214',
    'Abliterating model', 'Warming inference cache', 'Opening encrypted stream'
  ];
  let lastStep = -1;
  function stream(progress) {
    const step = Math.floor(progress * tasks.length * 2);
    if (step === lastStep) return;
    lastStep = step;
    const newest = Math.min(tasks.length - 1, Math.floor(step / 2));
    const rows = [];
    for (let index = Math.max(0, newest - 3); index <= newest; index++) {
      const row = document.createElement('div');
      const status = document.createElement('b');
      status.textContent = step > index * 2 ? '✓ OK' : '···';
      row.append(tasks[index], status);
      rows.push(row);
    }
    log.replaceChildren(...rows);
  }
  let width, height;
  function resize() {
    width = intro.clientWidth;
    height = intro.clientHeight;
    const scale = Math.min(devicePixelRatio, 2);
    for (const ctx of layers) {
      ctx.canvas.width = width * scale;
      ctx.canvas.height = height * scale;
      ctx.setTransform(scale,0,0,scale,0,0);
    }
  }
  resize();
  function wave(ctx, level, amplitude, phase, color) {
    const frequency = 2 * Math.PI / Math.max(360, width * .64);
    ctx.clearRect(0,0,width,height);
    ctx.beginPath();
    ctx.moveTo(0,height);
    for (let x=0; x<=width+2; x+=2) {
      ctx.lineTo(x, level + amplitude * Math.sin((x-width/2)*frequency + phase));
    }
    ctx.lineTo(width,height);
    ctx.fillStyle = color;
    ctx.fill();
    if (ctx !== layers[1]) return;
    // Match the hull to the water's height and slope at the center.
    ship.style.top = (level + amplitude * Math.sin(phase)) + 'px';
    image.style.rotate = Math.atan(amplitude * frequency * Math.cos(phase)) + 'rad';
  }
  function update() {
    if (width !== intro.clientWidth || height !== intro.clientHeight) resize();
    const time = reveal.currentTime || 0;
    const progress = Math.min(1, time / duration);
    const amplitude = reduced.matches ? 0 : Math.min(height*.024,width*.014);
    const level = height * (reduced.matches ? .62 : 1 - .40*progress);
    wave(layers[0],level-amplitude*.95,amplitude,time/410,'#3984da');
    wave(layers[1],level,amplitude,-time/340,'#429afb');
    stream(reduced.matches ? 1 : progress);
    label.value = Math.floor(progress*100) + '%';
    if (progress < 1) requestAnimationFrame(update);
  }
  update();
})();
