// The live demo in the header, and the tabs. Nothing leaves the browser.
{
  const $ = id => document.getElementById(id);

  // Heat map: 32 columns, as in the app. It starts with an example pattern and adds what the visitor does.
  const canvas = $('grid'), context = canvas.getContext('2d'), columns = 32;
  let rows = 0, size = 0, heat = [], waiting = false;
  const example = (x, y) => {
    const hill = (cx, cy, w, h, a) => a * Math.exp(-(((x - cx) / w) ** 2) - ((y - cy) / h) ** 2);
    const noise = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
    return (hill(.6, .12, .24, .16, 1.1) + hill(.93, .7, .16, .2, 1) + hill(.24, .97, .34, .1, .7) + hill(.42, .62, .1, .12, .5)) * (.25 + noise);
  };
  const draw = () => {
    waiting = false;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#2EE6C5';
    const gap = Math.max(1, size * .05);
    heat.forEach((h, i) => {
      context.globalAlpha = .025 + .35 * (1 - Math.exp(-h));
      context.fillRect((i % columns) * size, Math.floor(i / columns) * size, size - gap, size - gap);
    });
  };
  const redraw = () => { if (!waiting) { waiting = true; requestAnimationFrame(draw); } };
  const resize = () => {
    const box = canvas.getBoundingClientRect(), ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = box.width * ratio; canvas.height = box.height * ratio;
    size = canvas.width / columns;
    const now = Math.ceil(canvas.height / size);
    if (now !== rows) {
      rows = now;
      heat = Array.from({ length: columns * rows }, (_, i) => example((i % columns) / columns, Math.floor(i / columns) / rows));
    }
    draw();
  };
  const warm = (event, amount) => {
    const box = canvas.getBoundingClientRect();
    const x = Math.floor((event.clientX - box.left) / box.width * columns), y = Math.floor((event.clientY - box.top) / box.width * columns);
    if (x < 0 || y < 0 || x >= columns || y >= rows) return;
    heat[y * columns + x] += amount;
    redraw();
  };
  const watch = new ResizeObserver(resize);
  watch.observe(canvas);

  // The same rules as in the app: speed over at least 25 ms, jumps above 15 m/s and clicks within 20 ms don't count.
  const millimetres = 25.4 / 96;   // of a CSS pixel; the app knows the real size of the screen, a website doesn't
  let way = 0, top = 0, clicks = 0, fastest = Infinity, last = null, lastClick = -Infinity, start = null;
  const text = (id, value) => { $(id).textContent = value; };
  const number = (value, digits) => value.toLocaleString('en', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  addEventListener('pointermove', event => {
    const point = { x: event.clientX, y: event.clientY, t: event.timeStamp };
    if (last && point.t - last.t < 100) {
      const step = Math.hypot(point.x - last.x, point.y - last.y) * millimetres;
      if (step / Math.max(point.t - last.t, 1) < 15) { way += step; start.way += step; }
      if (point.t - start.t >= 25) {
        const speed = start.way / (point.t - start.t);   // mm per ms is m/s
        if (speed < 15) top = Math.max(top, speed);
        start = { t: point.t, way: 0 };
      }
      text('way', way < 1000 ? number(way / 10, 0) + ' cm' : number(way / 1000, 2) + ' m');
      if (top) text('top-speed', number(top * 3.6, 1) + ' km/h');
    } else {
      start = { t: point.t, way: 0 };
    }
    last = point;
    warm(event, .22);
  }, { passive: true });
  addEventListener('pointerdown', event => {
    const gap = event.timeStamp - lastClick;
    if (gap < 20) return;
    clicks += 1;
    text('clicks', number(clicks, 0));
    if (gap < 600000 && gap < fastest) {
      fastest = gap;
      text('fastest', gap < 1000 ? Math.round(gap) + ' ms' : number(gap / 1000, 1) + ' s');
    }
    lastClick = event.timeStamp;
    warm(event, 1);
  }, { passive: true });

  // Tabs, also with the arrow keys.
  const tabs = [...document.querySelectorAll('[role=tab]')];
  const select = tab => {
    for (const other of tabs) {
      other.setAttribute('aria-selected', other === tab);
      other.tabIndex = other === tab ? 0 : -1;
      $(other.getAttribute('aria-controls')).hidden = other !== tab;
    }
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', event => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      const next = tabs[(i + step + tabs.length) % tabs.length];
      select(next);
      next.focus();
      event.preventDefault();
    });
  });
}
