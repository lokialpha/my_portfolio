(() => {
  const canvas = document.querySelector(".snow");
  const toggle = document.querySelector(".snow-toggle");
  const ctx = canvas?.getContext("2d");
  if (!ctx || !toggle) return;

  const preference = "aungaung-snow";
  let enabled = false;
  try {
    enabled = localStorage.getItem(preference) === "on";
  } catch {
    // Storage is optional. Snow starts off for new visits.
  }

  // Paint the powder once. A cool, soft edge keeps white flakes visible on paper.
  function texture(dark, blurred) {
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 48;
    const paint = sprite.getContext("2d");
    function dab(x, y, radius, color, core) {
      const gradient = paint.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, color);
      gradient.addColorStop(core, color);
      gradient.addColorStop(1, color.slice(0, 7) + "00");
      paint.fillStyle = gradient;
      paint.fillRect(0, 0, 48, 48);
    }
    if (blurred) {
      dab(24, 25, 23, dark ? "#f4f9ffb0" : "#77a6cebb", .08);
      dab(18, 19, 17, "#ffffff8c", .05);
    } else {
      if (!dark) dab(26, 27, 21, "#648cb6", .54);
      dab(21, 20, 16, dark ? "#ffffff" : "#fbfdffce", .38);
      dab(14, 22, 10, "#fbffffcc", .36);
      dab(27, 14, 9, "#f2f9ff", .5);
    }
    return sprite;
  }

  let light, dark;
  const motion = matchMedia("screen and (prefers-reduced-motion: no-preference)");
  const flakes = [];
  let width, height, scale, radius, frame, lastTime;
  let gusts = [];
  let pointer = null;
  let finger = null;

  function resize() {
    const oldWidth = width;
    const oldHeight = height;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    scale = Math.min(devicePixelRatio, 1.5, Math.sqrt(3000000 / (width * height)));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    radius = Math.min(430, Math.max(180, Math.min(width, height) * .46));
    // A phone's address bar can change the height in the middle of a swipe.
    if (width !== oldWidth) {
      resetPointer();
      gusts = [];
    }
    for (const flake of flakes) {
      flake.x *= width / oldWidth;
      flake.y *= height / oldHeight;
    }
    const count = Math.min(1450, Math.round(width * height / 990));
    if (flakes.length > count) flakes.length = count;
    while (flakes.length < count) {
      const depth = Math.random();
      const near = depth > .965;
      const fall = 42 + 85 * depth + Math.random() * 32;
      flakes.push({
        x: Math.random() * width, y: Math.random() * height,
        vx: 0, vy: fall, fall, depth,
        phase: Math.random() * Math.PI * 2,
        size: near ? 15 + Math.random() * 15 : 3.3 + depth ** 5 * 11,
        opacity: (near ? .22 : .42) + Math.random() * .28,
        near
      });
    }
  }

  function move(event) {
    if (event.pointerType === "touch" || !event.isPrimary) return;
    const x = event.clientX;
    const y = event.clientY;
    if (!pointer) pointer = { x, y, fromX: x, fromY: y };
    pointer.x = x;
    pointer.y = y;
  }

  // Native scrolling cancels touch pointer events. Passive touch events keep
  // following the finger without taking over scrolling, taps or pinch zoom.
  function touch(event) {
    const single = event.touches.length === 1;
    if (event.type === "touchstart") {
      pointer = null;
      finger = single ? event.touches[0] : null;
      return;
    }
    if (!finger) return;
    const next = event.type === "touchmove" && single ? event.touches[0] : null;
    const point = event.type === "touchend" ? event.changedTouches[0] : next;
    if (point && point.identifier === finger.identifier) {
      // Short phone swipes cross a smaller wind radius. Keep enough lift to
      // carry falling flakes upward as well as sideways.
      blow(finger.clientX, finger.clientY, point.clientX, point.clientY, Math.max(1, 300 / radius));
    }
    finger = next;
  }

  function updateWind(dt) {
    if (!gusts.length && !pointer) return;
    // Each part of a stroke travels on after release. The moving front sweeps
    // up fresh snow and spreads out as the wind loses strength.
    const decay = Math.exp(-2.5 * dt);
    const travel = Math.exp(-1.35 * dt);
    gusts = gusts.filter(gust => {
      gust.x += gust.travelX * (1 - travel);
      gust.y += gust.travelY * (1 - travel);
      gust.travelX *= travel;
      gust.travelY *= travel;
      gust.radius += (radius * 1.32 - gust.radius) * (1 - decay);
      gust.vx *= decay;
      gust.vy *= decay;
      return Math.abs(gust.vx) + Math.abs(gust.vy) > .6;
    });
    if (!pointer) return;
    blow(pointer.fromX, pointer.fromY, pointer.x, pointer.y);
    pointer.fromX = pointer.x;
    pointer.fromY = pointer.y;
  }

  function blow(fromX, fromY, x, y, strength = 1) {
    // Distribute the impulse along the whole stroke, including fast swipes.
    const dx = x - fromX;
    const dy = y - fromY;
    const distance = Math.hypot(dx, dy);
    if (!distance) return;
    const steps = Math.ceil(distance / (radius * .22));
    const reach = radius * 1.1 / distance;
    for (let i = 0; i < steps; i++) {
      const t = (i + .5) / steps;
      gusts.push({
        x: fromX + dx * t, y: fromY + dy * t,
        travelX: dx * reach, travelY: dy * reach, radius: radius * .78,
        vx: 3.4 * strength * dx / steps, vy: 3.4 * strength * dy / steps
      });
    }
  }

  function animate(now) {
    const dt = Math.max(0, Math.min((now - lastTime) / 1000, .05));
    lastTime = now;
    updateWind(dt);
    const sprites = document.documentElement.dataset.theme === "dark" ? dark : light;
    const drift = Math.sin(now * .00042) * 23;
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const flake of flakes) {
      let wx = 0;
      let wy = 0;
      for (const gust of gusts) {
        const x = (flake.x - gust.x) / gust.radius;
        const y = (flake.y - gust.y) / gust.radius;
        const weight = 1 - x * x - y * y;
        if (weight <= 0) continue;
        // A broad current carries the center, rolling over at the edges.
        const curl = 2.1 * (gust.vx * y - gust.vy * x);
        wx += weight * weight * (gust.vx - curl * y);
        wy += weight * weight * (gust.vy + curl * x);
      }
      // Neighboring flakes ride the same undulations, but heavier flakes
      // respond and settle more slowly than fine powder.
      const roll = Math.sin(flake.x * .011 + flake.y * .008 - now * .003);
      const limit = 1 / Math.sqrt(1 + (wx * wx + wy * wy) / (880 * 880));
      const wind = limit * (1.18 - .35 * flake.depth);
      const follow = 1 - Math.exp(-(18 - 12 * flake.depth) * dt);
      const sway = Math.sin(flake.phase + now * .0012) * 15;
      const lift = Math.abs(wx) * (.18 + .24 * roll);
      flake.vx += (drift + sway + (wx + .18 * roll * wy) * wind - flake.vx) * follow;
      flake.vy += (flake.fall + (wy - lift) * wind - flake.vy) * follow;
      flake.x += flake.vx * dt;
      flake.y += flake.vy * dt;
      if (flake.x < -20) flake.x += width + 40;
      if (flake.x > width + 20) flake.x -= width + 40;
      if (flake.y > height + 20) {
        flake.y = -20;
        flake.x = Math.random() * width;
      }

      // In a gust the tumbling flakes stretch along their actual travel direction.
      const speed = Math.hypot(flake.vx, flake.vy);
      const stretch = Math.min(1, Math.max(0, speed - 135) / 550);
      const angle = Math.atan2(flake.vy, flake.vx) + Math.sin(flake.phase + now * .002) / (1 + 5 * stretch);
      const cos = Math.cos(angle) * scale;
      const sin = Math.sin(angle) * scale;
      ctx.setTransform(cos, sin, -sin, cos, flake.x * scale, flake.y * scale);
      ctx.globalAlpha = flake.opacity + .12 * stretch;
      const length = flake.size + (8 + flake.size * .28) * stretch;
      const breadth = flake.size * (.85 - .22 * stretch);
      ctx.drawImage(sprites[flake.near ? 1 : 0], -length / 2, -breadth / 2, length, breadth);
    }
    frame = requestAnimationFrame(animate);
  }

  function resetPointer(event) {
    if (event?.pointerType === "touch") return;
    pointer = null;
    finger = null;
  }

  const touchEvents = ["touchstart", "touchmove", "touchend", "touchcancel"];
  function sync() {
    cancelAnimationFrame(frame);
    const active = enabled && motion.matches;
    toggle.disabled = !motion.matches;
    toggle.setAttribute("aria-pressed", String(active));
    toggle.title = !motion.matches ? "Snow is paused for reduced motion" : active ? "Turn snow off" : "Turn snow on";
    canvas.hidden = !active || document.hidden;
    if (canvas.hidden) {
      window.removeEventListener("pointermove", move);
      for (const type of touchEvents) window.removeEventListener(type, touch);
      window.removeEventListener("resize", resize);
      window.removeEventListener("blur", resetPointer);
      document.documentElement.removeEventListener("pointerleave", resetPointer);
      resetPointer();
      gusts = [];
      flakes.length = 0;
      canvas.width = 0;
      return;
    }
    light ??= [texture(false, false), texture(false, true)];
    dark ??= [texture(true, false), texture(true, true)];
    resize();
    window.addEventListener("blur", resetPointer);
    document.documentElement.addEventListener("pointerleave", resetPointer);
    window.addEventListener("pointermove", move, { passive: true });
    for (const type of touchEvents) window.addEventListener(type, touch, { passive: true });
    window.addEventListener("resize", resize);
    lastTime = performance.now();
    frame = requestAnimationFrame(animate);
  }

  toggle.hidden = false;
  toggle.addEventListener("click", () => {
    enabled = !enabled;
    sync();
    try {
      localStorage.setItem(preference, enabled ? "on" : "off");
    } catch {
      // Keep the selection for this page when storage is unavailable.
    }
  });
  document.addEventListener("visibilitychange", sync);
  motion.addEventListener("change", sync);
  sync();
})();
