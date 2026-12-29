(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Coordinates and colors are from the original PNG exports. The animation
  // separates their plotted ink into layers, then returns to the original image.
  const marketColors = [[0, 87, 223], [0, 185, 255], [0, 87, 168], [0, 39, 114], [0, 191, 255]];
  const salaryColors = [
    [10, 30, 64], [27, 67, 138], [34, 79, 156], [58, 110, 197],
    [91, 134, 204], [124, 163, 224], [78, 142, 163], [107, 171, 193],
    [77, 123, 139], [93, 105, 126], [46, 46, 46], [26, 41, 69],
  ];
  const salaryGrid = new Set([16, 44, 73, 101, 130, 158, 187, 215, 244, 272]);
  const charts = {
    market: {
      size: [1569, 458],
      plots: [
        { area: [79, 115, 344, 276], colors: marketColors },
        { area: [836, 99, 345, 309], colors: marketColors },
      ],
      bars: [
        [561, 126, 68, 32], [561, 182, 74, 31], [561, 237, 71, 32],
        [561, 292, 106, 32], [561, 347, 33, 32],
        [1376, 114, 36, 34], [1350, 176, 25, 33, 'left'],
        [1365, 236, 10, 34, 'left'], [1376, 298, 11, 33], [1376, 358, 38, 34],
      ],
      direction: 'right',
    },
    outcomes: {
      size: [1200, 437],
      plots: [{ area: [70, 12, 1090, 289], colors: salaryColors, grid: salaryGrid }],
      bars: [],
    },
    impact: {
      size: [1945, 1600],
      plots: [],
      bars: [
        [415, 241, 111, 533], [580, 241, 111, 109, 'down'],
        [745, 346, 111, 4], [909, 347, 111, 281, 'down'],
        [1074, 442, 111, 186], [1239, 442, 111, 26, 'down'], [1404, 467, 110, 307],
        ...[
          [206, 1160, 48], [254, 1259, 49], [341, 1179, 47], [388, 1255, 48],
          [475, 1145, 47], [522, 1221, 48], [609, 1103, 47], [656, 1209, 48],
          [743, 1156, 48], [791, 1297, 47], [877, 1133, 48], [925, 1224, 47],
          [1011, 1122, 48], [1059, 1247, 47], [1145, 1103, 48], [1193, 1217, 47],
          [1279, 1228, 48], [1327, 1278, 48], [1413, 1122, 48], [1461, 1228, 48],
          [1547, 1129, 48], [1595, 1164, 48], [1681, 1133, 48], [1729, 1209, 48],
        ].map(([x, y, width]) => [x, y, width, 1457 - y]),
      ],
      direction: 'up',
    },
  };

  function surface(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  // Match antialiased pixels to their source series, allowing for blends with
  // the underlying white or pale grid line. Each layer retains the exact pixels.
  function nearestSeries(red, green, blue, background, colors) {
    const dr = red - background[0];
    const dg = green - background[1];
    const db = blue - background[2];
    let index = 0;
    let error = Infinity;
    for (let i = 0; i < colors.length; i += 1) {
      const [r, g, b] = colors[i];
      const weight = Math.max(0, Math.min(1, (dr * r + dg * g + db * b) / (r * r + g * g + b * b)));
      const distance = (dr - r * weight) ** 2 + (dg - g * weight) ** 2 + (db - b * weight) ** 2;
      if (distance < error) {
        error = distance;
        index = i;
      }
    }
    return index;
  }

  function separatePlot(base, { area, colors, grid }) {
    const [x, y, width, height] = area;
    const pixels = base.getImageData(x, y, width, height);
    const ink = colors.map(() => base.createImageData(width, height));
    const white = [255, 255, 255];
    const gridColor = [221, 227, 236];
    const palette = [white, gridColor].map(background => (
      colors.map(color => color.map((channel, index) => channel - background[index]))
    ));

    for (let row = 0; row < height; row += 1) {
      const onGrid = grid?.has(y + row) ? 1 : 0;
      const background = onGrid ? gridColor : white;
      for (let col = 0; col < width; col += 1) {
        const offset = (row * width + col) * 4;
        const red = pixels.data[offset];
        const green = pixels.data[offset + 1];
        const blue = pixels.data[offset + 2];
        const isInk = grid
          ? Math.max(Math.abs(red - background[0]), Math.abs(green - background[1]), Math.abs(blue - background[2])) > 7
          : Math.max(red, green, blue) - Math.min(red, green, blue) > 7;
        if (!isInk || (grid && x + col === 77 && red === green && green === blue)) continue;

        const series = nearestSeries(red, green, blue, background, palette[onGrid]);
        ink[series].data.set([red, green, blue, 255], offset);
        pixels.data.set(background, offset);
      }
    }

    base.putImageData(pixels, x, y);
    return ink.map(layer => {
      const canvas = surface(width, height);
      canvas.getContext('2d').putImageData(layer, 0, 0);
      return { x, y, canvas };
    });
  }

  const prepared = new Map();
  function prepare(image, name) {
    if (prepared.has(name)) return prepared.get(name);
    const chart = charts[name];
    if (image.naturalWidth !== chart.size[0] || image.naturalHeight !== chart.size[1]) return null;
    const base = surface(...chart.size);
    const context = base.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0);
    const lines = chart.plots.flatMap(plot => separatePlot(context, plot));
    const bars = chart.bars.map(([x, y, width, height, direction = chart.direction]) => {
      const canvas = surface(width, height);
      canvas.getContext('2d').drawImage(base, x, y, width, height, 0, 0, width, height);
      context.fillStyle = '#fff';
      context.fillRect(x, y, width, height);
      return { x, y, canvas, direction };
    });
    const layers = { base, lines, bars };
    prepared.set(name, layers);
    return layers;
  }

  function drawBar(context, { x, y, canvas, direction }, progress) {
    if (progress <= 0) return;
    const horizontal = direction === 'left' || direction === 'right';
    const width = canvas.width * (horizontal ? progress : 1);
    const height = canvas.height * (horizontal ? 1 : progress);
    context.drawImage(canvas, x + (direction === 'left' ? canvas.width - width : 0),
      y + (direction === 'up' ? canvas.height - height : 0), width, height);
  }

  const active = new Map();
  const pending = new WeakMap();
  function stopChart(image) {
    pending.delete(image);
    const stop = active.get(image);
    if (stop) stop();
  }

  async function animateChart(image) {
    if (!image || reducedMotion.matches) return;
    stopChart(image);
    const request = {};
    pending.set(image, request);

    try {
      await image.decode();
      if (pending.get(image) !== request || reducedMotion.matches || !image.getClientRects().length) return;
      const name = image.dataset.chartMotion;
      const layers = prepare(image, name);
      if (!layers) return;
      const { base, lines, bars } = layers;
      const display = surface(base.width, base.height);
      display.className = [image.className, 'chart-motion-canvas'].filter(Boolean).join(' ');
      display.setAttribute('aria-hidden', 'true');
      const context = display.getContext('2d', { alpha: false });
      context.drawImage(base, 0, 0);
      image.after(display);
      let frame;
      const stop = () => {
        cancelAnimationFrame(frame);
        display.remove();
        active.delete(image);
      };
      active.set(image, stop);
      const start = performance.now();
      function advance(now) {
        const time = now - start;
        context.drawImage(base, 0, 0);
        let complete = true;
        lines.forEach(({ x, y, canvas }, index) => {
          const progress = Math.min(1, Math.max(0, (time - index * 47) / 1150));
          complete = complete && progress === 1;
          const width = Math.floor(canvas.width * progress);
          if (width) context.drawImage(canvas, 0, 0, width, canvas.height, x, y, width, canvas.height);
        });
        bars.forEach((bar, index) => {
          const delay = name === 'impact' && index >= 7 ? 430 + (index - 7) * 41 : index * 78;
          const progress = Math.min(1, Math.max(0, (time - delay) / 550));
          complete = complete && progress === 1;
          drawBar(context, bar, 1 - (1 - progress) ** 3);
        });
        if (complete) stop();
        else frame = requestAnimationFrame(advance);
      }
      frame = requestAnimationFrame(advance);
    } catch {
      // The static original remains available if animation cannot run.
    }
  }

  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) document.querySelectorAll('[data-chart-motion]').forEach(stopChart);
  });

  if ('IntersectionObserver' in window) {
    const cardObserver = new IntersectionObserver(entries => {
      entries.filter(entry => entry.isIntersecting).forEach(({ target }) => {
        target.classList.add('mobile-chart-visible');
        animateChart(target.querySelector('[data-chart-motion]'));
        cardObserver.unobserve(target);
      });
    }, { threshold: 0.1 });
    document.querySelectorAll('#products .product-exhibit').forEach(card => cardObserver.observe(card));
  }
})();

// Trace the markers in education-outcomes/exhibits/salary-outcomes.png.
// Coordinates are image rows, not raw salaries. The overall line is the
// published average across all cohorts, not the mean of these three examples.
(() => {
  const chart = document.querySelector('.salary-chart');
  if (!chart) return;
  const plot = chart.querySelector('.salary-plot');
  const series = [
    { label: '2015 Grads', color: '#55f3db', rows: [244, 200, 213.5, 181.5, 178.5, 207, 234.5, 160.5, 29.5, 118, 201] },
    { label: '2016 Grads', color: '#58aaff', rows: [244, 239, 216, 187, 211, 163.5, 169.5, 146.5, 219, 279.5] },
    { label: '2017 Grads', color: '#a5a0ff', rows: [244, 237, 176, 249.5, 166.5, 263, 215, 194, 193, 154.5] },
    { label: 'Overall Avg', color: '#f3f9ff', rows: [244, 247, 232, 222.5, 209, 217, 207.5, 200.5, 161, 182.5, 213] },
  ];
  const top = 16, bottom = 301;
  const percent = row => (row - top) / (bottom - top) * 100;
  const estimate = row => Math.round(60 + (bottom - row) * 200 / (bottom - top));
  const value = row => row === 244 ? '100' : '≈' + estimate(row);

  function curve(rows) {
    const slope = i => ((rows[i + 1] ?? rows[i]) - (rows[i - 1] ?? rows[i])) / 6;
    let path = 'M0 ' + rows[0];
    for (let i = 1; i < rows.length; i++) {
      const x = i * 100;
      path += ` C${x - 67} ${rows[i - 1] + slope(i - 1)} ${x - 33} ${rows[i] - slope(i)} ${x} ${rows[i]}`;
    }
    return path;
  }

  const key = document.createElement('div');
  key.className = 'salary-key';
  key.innerHTML = '<span>Years after graduation</span>';
  chart.append(key);

  const grid = document.createElement('div');
  grid.className = 'salary-grid';
  grid.setAttribute('aria-hidden', 'true');
  for (const n of [100, 150, 200, 250]) {
    grid.innerHTML += `<span style="top:${(260 - n) / 2}%">${n}</span>`;
  }
  for (let year = 0; year <= 10; year++) {
    grid.innerHTML += `<b style="left:${year * 10}%">${year}</b>`;
  }
  plot.append(grid);

  series.forEach(({ label, color, rows }, index) => {
    const path = curve(rows);
    const layer = document.createElement('div');
    layer.className = 'salary-series';
    layer.style.setProperty('--ink-line', color);
    layer.style.setProperty('--delay', [400, 0, 200, 600][index] + 'ms');
    layer.style.setProperty('--duration', (rows.length - 1) * 240 + 'ms');
    layer.style.setProperty('--extent', (rows.length - 1) * 10 + '%');
    layer.setAttribute('aria-hidden', 'true');
    const area = index ? '' : `
      <defs><linearGradient id="salary-fill" x1="0" x2="0" y1="0" y2="1">
        <stop stop-color="${color}" stop-opacity=".28"/>
        <stop offset="1" stop-color="${color}" stop-opacity="0"/>
      </linearGradient></defs>
      <path fill="url(#salary-fill)" d="${path} L1000 ${bottom} H0 Z"/>`;
    layer.innerHTML = `<svg viewBox="0 ${top} 1000 ${bottom - top}" preserveAspectRatio="none">
      ${area}<path d="${path}" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke"
      stroke-linecap="round" stroke-width="${index ? 2 : 3.2}" ${index === 3 ? 'stroke-dasharray="5 7"' : ''}/>
      </svg>`;
    rows.forEach((row, year) => {
      if (!year && index) return;
      const point = document.createElement('i');
      point.style.cssText = `left:${year * 10}%;top:${percent(row)}%;--at:${year * 240}ms`;
      if (!index && year === 8) {
        point.className = 'salary-peak';
        point.dataset.index = value(row);
      }
      layer.append(point);
    });
    plot.append(layer);
    key.insertAdjacentHTML('beforeend', `<span style="--ink-line:${color}">${label}</span>`);
  });

  const cursor = document.createElement('div');
  cursor.className = 'salary-cursor';
  cursor.setAttribute('aria-hidden', 'true');
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = 0;
  slider.max = 10;
  slider.value = 8;
  slider.setAttribute('aria-label', 'Salary index by years after graduation');
  const marker = document.createElement('span');
  marker.className = 'salary-selector-marker';
  marker.setAttribute('aria-hidden', 'true');
  const description = document.createElement('span');
  description.id = 'salary-chart-description';
  description.className = 'salary-visually-hidden';
  description.textContent = 'Approximate index values traced from an anonymized exhibit. Use the arrow keys to compare years after graduation.';
  slider.setAttribute('aria-describedby', description.id);
  plot.append(cursor, marker, slider, description);

  function inspect(year) {
    const values = series.filter(s => year < s.rows.length);
    slider.value = year;
    slider.setAttribute('aria-valuetext', 'Year ' + year + ', ' + values.map(s =>
      s.label + ' ' + value(s.rows[year]).replace('≈', 'approximately ')).join(', '));
    cursor.style.left = year * 10 + '%';
    marker.style.left = year * 10 + '%';
    cursor.classList.toggle('align-left', year >= 5);
    cursor.innerHTML = `<div><strong>Year ${year}</strong>` + values.map(s =>
      `<span style="--ink-line:${s.color}">${s.label}<b>${value(s.rows[year])}</b></span>`).join('') + '</div>' +
      values.map(s => `<i style="top:${percent(s.rows[year])}%;background:${s.color}"></i>`).join('');
  }
  inspect(8);
  function reveal(year) {
    chart.classList.add('drawn', 'inspecting');
    if (+slider.value !== year || cursor.style.left !== year * 10 + '%') inspect(year);
  }
  const dismiss = () => chart.classList.remove('inspecting');
  slider.addEventListener('input', () => reveal(+slider.value));
  slider.addEventListener('focus', () => {
    if (slider.matches(':focus-visible')) reveal(+slider.value);
  });
  slider.addEventListener('blur', dismiss);
  slider.addEventListener('keydown', event => {
    if (event.key === 'Escape') dismiss();
  });
  slider.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    const { left, width } = plot.getBoundingClientRect();
    reveal(Math.max(0, Math.min(10, Math.round(10 * (event.clientX - left) / width))));
  });
  slider.addEventListener('pointerdown', () => reveal(+slider.value));
  slider.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse' && !slider.matches(':focus-visible')) dismiss();
  });
})();

// Keep the fixed mobile briefing button clear of the interactive hero.
(() => {
  const hero = document.querySelector('.salary-hero');
  if (!hero || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(([entry]) => {
    document.body.classList.toggle('salary-hero-visible', entry.isIntersecting);
  }, { threshold: 0 }).observe(hero);
})();
