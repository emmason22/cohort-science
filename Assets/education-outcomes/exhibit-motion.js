(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!('IntersectionObserver' in window)) return;

  // Coordinates refer to the original raster exports. Retain their labels,
  // legends, and framing while the plotted regions settle into place.
  const plots = {
    'example-1': [{ box: [110, 98, 902, 170], motion: 'up', fill: 'grid' }],
    'example-2': [{ box: [296, 16, 295, 294], motion: 'radar', fill: 'color' }],
    'example-3': [{ box: [85, 16, 1074, 334], motion: 'right', fill: 'columns' }],
    'example-4': [{ box: [70, 7, 1090, 296], motion: 'right', fill: 'grid' }],
    'example-5': [{ box: [308, 8, 490, 310], motion: 'fade', fill: 'map' }],
    'example-6': [{ box: [19, 4, 1162, 553], motion: 'right', fill: 'flow' }],
    'example-7': [
      { box: [96, 39, 590, 405], motion: 'up', fill: 'white' },
      { box: [830, 55, 336, 371], motion: 'right', fill: 'white' }
    ],
    'example-8': [
      { box: [45, 124, 1081, 220], motion: 'up', fill: 'white' },
      { box: [262, 638, 224, 230], motion: 'right', fill: 'white' },
      { box: [804, 638, 225, 237], motion: 'right', fill: 'white' }
    ]
  };

  function makeBackdrop(image, regions) {
    const backdrop = document.createElement('canvas');
    backdrop.width = image.naturalWidth;
    backdrop.height = image.naturalHeight;
    const ctx = backdrop.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(image, 0, 0);

    for (const { box: [x, y, width, height], fill } of regions) {
      const pixels = ctx.getImageData(x, y, width, height);
      const data = pixels.data;
      const grid = fill === 'grid' ? ctx.getImageData(x - 3, y, 1, height).data : null;
      for (let row = 0; row < height; row++) {
        for (let col = 0; col < width; col++) {
          const i = (row * width + col) * 4;
          const [red, green, blue] = [data[i], data[i + 1], data[i + 2]];
          const chroma = Math.max(red, green, blue) - Math.min(red, green, blue);
          let tone = 255;
          if (fill === 'map') {
            if (chroma < 22 && (red < 175 || red > 244)) continue;
            tone = 244;
          } else if (fill === 'color') {
            if (chroma < 11 && red > 108) continue;
            tone = 248;
          } else if (fill === 'flow') {
            if (chroma < 20 && red < 116) continue;
            tone = 255;
          } else if (fill === 'columns') {
            tone = col % 107 < 1 ? 223 : 255;
          } else if (grid) {
            tone = grid[row * 4] > 215 && grid[row * 4] < 247 ? 229 : 255;
          }
          data[i] = tone;
          data[i + 1] = tone;
          data[i + 2] = tone;
        }
      }
      ctx.putImageData(pixels, x, y);
    }
    return backdrop;
  }

  function paint(ctx, image, region, progress) {
    const [x, y, width, height] = region.box;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, width, height);
    ctx.clip();
    if (region.motion === 'up') {
      ctx.translate(0, y + height);
      ctx.scale(1, progress);
      ctx.translate(0, -(y + height));
    } else if (region.motion === 'right' && region.fill === 'white') {
      ctx.translate(x, 0);
      ctx.scale(progress, 1);
      ctx.translate(-x, 0);
    } else if (region.motion === 'right') {
      ctx.beginPath();
      ctx.rect(x, y, width * progress, height);
      ctx.clip();
    } else if (region.motion === 'radar') {
      ctx.beginPath();
      ctx.ellipse(x + width / 2, y + height / 2, width * .73 * progress,
        height * .73 * progress, 0, 0, Math.PI * 2);
      ctx.clip();
    } else {
      ctx.globalAlpha = progress;
    }
    ctx.drawImage(image, x, y, width, height, x, y, width, height);
    ctx.restore();
  }

  for (const [id, regions] of Object.entries(plots)) {
    const topic = document.getElementById(id);
    const image = topic?.querySelector('.outcome-exhibit');
    if (!image) continue;
    const stage = document.createElement('div');
    stage.className = 'outcome-exhibit-stage';
    image.before(stage);
    stage.append(image);
    const canvas = document.createElement('canvas');
    canvas.className = 'outcome-exhibit-motion';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.hidden = true;
    stage.append(canvas);
    let backdrop;
    let frame = 0;
    let entrance;
    let played = false;
    let questionReady = false;
    let visible = false;
    if (!reducedMotion.matches) stage.style.visibility = 'hidden';

    function finish() {
      cancelAnimationFrame(frame);
      canvas.hidden = true;
    }

    function play() {
      if (played || !questionReady || !visible || reducedMotion.matches || !topic.open || !image.naturalWidth) return;
      played = true;
      const ctx = canvas.getContext('2d');
      stage.style.visibility = '';
      entrance = stage.animate?.(
        [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 260, easing: 'ease-out' }
      );
      if (!ctx) return;
      try {
        backdrop ||= makeBackdrop(image, regions);
      } catch {
        return;
      }
      if (!backdrop) return;
      canvas.width = backdrop.width;
      canvas.height = backdrop.height;
      const started = performance.now();
      ctx.drawImage(backdrop, 0, 0);
      canvas.hidden = false;
      function tick(now) {
        const elapsed = (now - started) / 1250;
        if (elapsed >= 1 || !topic.open || reducedMotion.matches) {
          finish();
          return;
        }
        ctx.drawImage(backdrop, 0, 0);
        for (const [index, region] of regions.entries()) {
          const t = Math.min(1, Math.max(0, elapsed * 1.2 - index * .1));
          if (t > 0) paint(ctx, image, region, 1 - (1 - t) ** 2);
        }
        frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) play();
    }, { threshold: .12 });
    observer.observe(stage);
    image.addEventListener('load', play);
    image.addEventListener('error', () => { stage.style.visibility = ''; });
    topic.addEventListener('outcome-question-ready', () => {
      questionReady = true;
      requestAnimationFrame(play);
    });
    topic.addEventListener('toggle', () => {
      if (!topic.open) {
        finish();
        entrance?.cancel();
        played = false;
        questionReady = false;
        stage.style.visibility = reducedMotion.matches ? '' : 'hidden';
      }
    });
    reducedMotion.addEventListener('change', () => {
      if (!reducedMotion.matches) return;
      finish();
      entrance?.cancel();
      stage.style.visibility = '';
    });
  }
})();
