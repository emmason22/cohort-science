(() => {
  const demo = document.querySelector('.outcome-demo');
  const topicList = demo?.querySelector('.outcome-topics');
  const topics = [...(topicList?.querySelectorAll('.outcome-topic') || [])];
  if (!topics.length) return;

  const switcher = document.createElement('div');
  switcher.className = 'outcome-topic-switcher';
  const navigator = document.createElement('nav');
  navigator.className = 'outcome-topic-navigation';
  navigator.setAttribute('aria-label', 'Outcomes examples');
  const links = new Map();
  const examples = document.createElement('details');
  examples.className = 'outcome-research-examples';
  const examplesLabel = document.createElement('summary');
  examplesLabel.textContent = 'View samples of institutional research';
  examples.append(examplesLabel);
  const openTopic = (topic) => {
    const hash = '#' + topic.id;
    if (location.hash !== hash) history.pushState(null, '', hash);
    examples.open = true;
    topic.open = true;
    requestAnimationFrame(() => topic.scrollIntoView({ block: 'start', behavior: 'instant' }));
  };
  const select = document.createElement('select');
  select.setAttribute('aria-label', 'Choose an outcomes example');
  const placeholder = new Option('Choose an example', '');
  placeholder.disabled = true;
  select.add(placeholder);
  for (const topic of topics) {
    const name = topic.querySelector('.outcome-topic-name').textContent.trim();
    select.add(new Option(name, topic.id));
    const link = document.createElement('a');
    link.href = '#' + topic.id;
    link.textContent = name;
    link.addEventListener('click', (event) => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openTopic(topic);
    });
    links.set(topic.id, link);
    navigator.append(link);
  }
  const layout = document.createElement('div');
  layout.className = 'outcome-exhibit-layout';
  topicList.before(layout);
  layout.append(navigator, examples);
  examples.append(topicList);
  const revealLinkedTopic = () => {
    if (topics.some((topic) => '#' + topic.id === location.hash)) examples.open = true;
  };
  window.addEventListener('hashchange', revealLinkedTopic);
  revealLinkedTopic();
  const sync = () => {
    const active = topics.find((topic) => topic.open)?.id || '';
    select.value = active;
    for (const [id, link] of links) {
      if (id === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  };
  switcher.append(select);
  layout.before(switcher);
  examplesLabel.addEventListener('click', (event) => {
    if (examples.open || topics.some((topic) => topic.open)) return;
    event.preventDefault();
    const picker = switcher.getClientRects().length ? select : navigator.querySelector('a');
    picker?.focus();
  });
  select.addEventListener('change', () => {
    const topic = topics.find((item) => item.id === select.value);
    if (topic) openTopic(topic);
  });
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
  const setDetail = (show) => {
    viewport.classList.toggle('is-detail', show);
    fit.setAttribute('aria-pressed', String(!show));
    detail.setAttribute('aria-pressed', String(show));
    viewport.scrollTo(0, 0);
  };
  fit.addEventListener('click', () => setDetail(false));
  detail.addEventListener('click', () => setDetail(true));
  toolbar.append(fit, detail);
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
      setDetail(false);
      close.focus();
    });
  }
})();
