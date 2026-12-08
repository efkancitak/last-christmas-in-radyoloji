// Ana sayfada hafif kar yağışı. Sekme gizlenince ve hareket azaltma tercihinde durur.
export function startSnow(canvas) {
  const context = canvas?.getContext('2d');
  if (!context || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  let flakes = [];
  let width = 0;
  let height = 0;
  let frame = 0;
  let last = performance.now();
  const ratio = Math.min(2, window.devicePixelRatio || 1);

  function size() {
    const box = canvas.getBoundingClientRect();
    width = box.width;
    height = box.height;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = Math.min(110, Math.round(width * height / 14000));
    flakes = Array.from({length:count}, (_, index) => flakes[index] ?? make(true));
  }

  function make(anywhere) {
    const depth = Math.random();
    return {
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : -6,
      r: 0.7 + depth * 2.1,
      speed: 14 + depth * 34,
      sway: 8 + Math.random() * 16,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.25 + depth * 0.55
    };
  }

  function draw(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    context.clearRect(0, 0, width, height);
    context.fillStyle = '#ffffff';
    for (const flake of flakes) {
      flake.y += flake.speed * dt;
      flake.phase += dt * 0.9;
      if (flake.y > height + 6) Object.assign(flake, make(false));
      context.globalAlpha = flake.alpha;
      context.beginPath();
      context.arc(flake.x + Math.sin(flake.phase) * flake.sway, flake.y, flake.r, 0, Math.PI * 2);
      context.fill();
    }
    frame = requestAnimationFrame(draw);
  }

  function visibility() {
    cancelAnimationFrame(frame);
    if (!document.hidden) { last = performance.now(); frame = requestAnimationFrame(draw); }
  }

  size();
  frame = requestAnimationFrame(draw);
  const observer = new ResizeObserver(size);
  observer.observe(canvas);
  document.addEventListener('visibilitychange', visibility);
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    document.removeEventListener('visibilitychange', visibility);
  };
}
