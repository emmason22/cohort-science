(() => {
  const demo = document.querySelector('.outcome-demo');
  const topics = [...document.querySelectorAll('.outcome-topic')];
  if (!demo || !topics.length) return;

  const switcher = document.createElement('div');
  switcher.className = 'outcome-topic-switcher';
  const select = document.createElement('select');
  select.setAttribute('aria-label', 'Choose an outcomes example');
  const placeholder = new Option('Choose an example', '');
  placeholder.disabled = true;
  select.add(placeholder);
  for (const topic of topics) {
    const name = topic.querySelector('.outcome-topic-name').textContent.trim();
    select.add(new Option(name, topic.id));
  }
  const sync = () => { select.value = topics.find((topic) => topic.open)?.id || ''; };
  switcher.append(select);
  demo.querySelector('.outcome-demo-intro').after(switcher);
  select.addEventListener('change', () => {
    const topic = topics.find((item) => item.id === select.value);
    if (!topic) return;
    history.pushState(null, '', '#' + topic.id);
    topic.open = true;
    requestAnimationFrame(() => topic.scrollIntoView({ block: 'start', behavior: 'instant' }));
  });
  for (const topic of topics) topic.addEventListener('toggle', sync);
  sync();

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
  dialog.append(header, viewport);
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
    image.closest('.outcome-exhibit-scroll').append(button);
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
      viewport.scrollTo(0, 0);
      close.focus();
    });
  }
})();
