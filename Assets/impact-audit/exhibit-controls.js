(() => {
  const demo = document.querySelector('.outcome-demo');
  const topicList = demo?.querySelector('.outcome-topics');
  const topics = [...(topicList?.querySelectorAll('.outcome-topic') || [])];
  if (!topics.length) return;

  demo.classList.add('has-outcome-pills');
  const pillIcons = [
    '<path d="M4 16l5-5 4 4 7-8"/><path d="M15 7h5v5"/>',
    '<circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1M16 4a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5v1"/>',
    '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M22 12h-3M12 22v-3M2 12h3"/>',
    '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5c-.7-.7-1.8-1-3.1-1-1.8 0-3.1.9-3.1 2.3 0 3.5 6.2 1.7 6.2 5.1 0 1.5-1.4 2.6-3.4 2.6-1.4 0-2.7-.5-3.5-1.3M12 5.5v13"/>',
    '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    '<circle cx="5" cy="7" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><circle cx="7" cy="19" r="2"/><path d="M7 7l10-1M6 9l1 8M9 18l7-1M18 8v8M8 8l8 8"/>',
    '<circle cx="12" cy="12" r="9"/><path d="M12 7v6l4 2"/>',
    '<path d="M4 21V7l8-4 8 4v14M8 10h2M14 10h2M8 14h2M14 14h2M10 21v-3h4v3"/>',
    '<path d="M4 5h16v11H9l-5 4V5Z"/><path d="M8 9h8M8 12h6"/>'
  ];
  const pills = document.createElement('div');
  pills.className = 'outcome-topic-pills';
  pills.setAttribute('role', 'group');
  pills.setAttribute('aria-label', 'Impact Audit sample exhibits');
  const buttons = new Map();
  const openTopic = (topic) => {
    const hash = '#' + topic.id;
    if (location.hash !== hash) history.pushState(null, '', hash);
    for (const item of topics) {
      if (item !== topic) item.open = false;
    }
    topic.open = true;
    sync();
  };
  for (const [index, topic] of topics.entries()) {
    const name = topic.querySelector('.outcome-topic-name').textContent.trim();
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'outcome-topic-pill';
    button.setAttribute('aria-controls', topic.id);
    const prepareImage = () => {
      const image = topic.querySelector('.outcome-exhibit');
      if (image) image.loading = 'eager';
    };
    button.addEventListener('pointerdown', prepareImage);
    button.addEventListener('focus', prepareImage);
    button.innerHTML = `<span class="outcome-topic-pill-icon" aria-hidden="true"><svg viewBox="0 0 24 24">${pillIcons[index]}</svg></span><span>${name}</span>`;
    button.addEventListener('click', () => {
      if (topic.open) {
        topic.open = false;
        history.replaceState(null, '', '#dashboard-preview');
      } else {
        openTopic(topic);
      }
      sync();
    });
    button.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      const nextIndex = (index + (event.key === 'ArrowRight' ? 1 : -1) + topics.length) % topics.length;
      const nextTopic = topics[nextIndex];
      buttons.get(nextTopic.id)?.focus();
      openTopic(nextTopic);
    });
    buttons.set(topic.id, button);
    pills.append(button);
  }
  const layout = document.createElement('div');
  layout.className = 'outcome-exhibit-layout';
  topicList.before(layout);
  layout.append(topicList);
  layout.before(pills);
  const methodologyLink = demo.querySelector('.outcome-methodology-link');
  if (methodologyLink) pills.after(methodologyLink);
  const sync = () => {
    const active = topics.find((topic) => topic.open)?.id || '';
    for (const [id, button] of buttons) {
      const selected = id === active;
      button.setAttribute('aria-expanded', String(selected));
    }
  };
  for (const topic of topics) topic.addEventListener('toggle', sync);
  sync();

  const methodology = demo.querySelector('#outcomes-methodology');
  const openMethodology = () => {
    if (methodology && location.hash === '#outcomes-methodology') methodology.open = true;
  };
  demo.querySelector('.outcome-methodology-link')?.addEventListener('click', (event) => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (methodology) methodology.open = true;
  });
  window.addEventListener('hashchange', openMethodology);
  openMethodology();

  if (typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'outcome-chart-dialog';
  dialog.setAttribute('aria-labelledby', 'outcome-chart-dialog-title');
  const header = document.createElement('header');
  const title = document.createElement('h2');
  title.id = 'outcome-chart-dialog-title';
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'outcome-chart-close';
  close.setAttribute('aria-label', 'Close enlarged chart');
  close.textContent = '×';
  header.append(title, close);
  const viewport = document.createElement('div');
  viewport.className = 'outcome-chart-dialog-image';
  viewport.tabIndex = 0;
  viewport.setAttribute('role', 'region');
  viewport.setAttribute('aria-label', 'Enlarged chart image');
  const enlarged = document.createElement('img');
  viewport.append(enlarged);
  const toolbar = document.createElement('div');
  toolbar.className = 'outcome-chart-view-options';
  const fit = document.createElement('button');
  const detail = document.createElement('button');
  fit.type = detail.type = 'button';
  fit.textContent = 'Fit chart';
  detail.textContent = 'Show detail';
  const zoomOut = document.createElement('button');
  const zoomIn = document.createElement('button');
  zoomOut.type = zoomIn.type = 'button';
  zoomOut.className = zoomIn.className = 'impact-chart-zoom';
  zoomOut.setAttribute('aria-label', 'Zoom out');
  zoomIn.setAttribute('aria-label', 'Zoom in');
  zoomOut.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>';
  zoomIn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg>';
  const zoomStatus = document.createElement('span');
  zoomStatus.className = 'impact-chart-zoom-status';
  zoomStatus.setAttribute('role', 'status');
  zoomStatus.setAttribute('aria-atomic', 'true');
  enlarged.draggable = false;
  let zoom = 1;
  const setZoom = (level, reset = false) => {
    const previousWidth = enlarged.getBoundingClientRect().width || viewport.clientWidth;
    const previousHeight = enlarged.getBoundingClientRect().height || viewport.clientHeight;
    const centerX = (viewport.scrollLeft + viewport.clientWidth / 2) / previousWidth;
    const centerY = (viewport.scrollTop + viewport.clientHeight / 2) / previousHeight;
    zoom = Math.max(1, Math.min(3, level));
    enlarged.style.width = `${zoom * 100}%`;
    fit.setAttribute('aria-pressed', String(zoom === 1));
    detail.setAttribute('aria-pressed', String(zoom === 3));
    zoomOut.disabled = zoom === 1;
    zoomIn.disabled = zoom === 3;
    zoomStatus.textContent = `Zoom ${Math.round(zoom * 100)}%`;
    if (reset || zoom === 1) {
      viewport.scrollTo(0, 0);
    } else {
      viewport.scrollTo(
        centerX * enlarged.getBoundingClientRect().width - viewport.clientWidth / 2,
        centerY * enlarged.getBoundingClientRect().height - viewport.clientHeight / 2
      );
    }
  };
  fit.addEventListener('click', () => setZoom(1));
  detail.addEventListener('click', () => setZoom(3));
  zoomOut.addEventListener('click', () => setZoom(zoom - .5));
  zoomIn.addEventListener('click', () => setZoom(zoom + .5));
  toolbar.append(fit, detail, zoomOut, zoomIn, zoomStatus);
  dialog.append(header, toolbar, viewport);
  document.body.append(dialog);
  let opener;

  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    opener?.focus({ preventScroll: true });
    document.body.classList.remove('outcome-chart-dialog-open');
  });

  for (const topic of topics) {
    const name = topic.querySelector('.outcome-topic-name').textContent.trim();
    const image = topic.querySelector('.outcome-exhibit');
    if (!image) continue;
    const button = document.createElement('button');
    button.className = 'outcome-chart-enlarge';
    button.type = 'button';
    button.textContent = 'Enlarge chart';
    button.setAttribute('aria-label', 'Enlarge ' + name + ' chart');
    button.setAttribute('aria-haspopup', 'dialog');
    image.closest('.outcome-exhibit-scroll').before(button);
    image.classList.add('outcome-exhibit-enlargeable');
    image.addEventListener('click', () => button.click());
    button.addEventListener('click', () => {
      opener = button;
      title.textContent = name;
      enlarged.src = image.currentSrc || image.src;
      enlarged.alt = image.alt;
      enlarged.width = Number(image.getAttribute('width'));
      enlarged.height = Number(image.getAttribute('height'));
      dialog.showModal();
      document.body.classList.add('outcome-chart-dialog-open');
      setZoom(1, true);
      close.focus();
    });
  }
})();
