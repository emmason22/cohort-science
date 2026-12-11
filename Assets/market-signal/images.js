(() => {
  // Start the selected chart while its question is appearing. Leave the
  // other full-resolution charts alone, especially on metered connections.
  const pills = document.querySelector('.outcome-topic-pills');
  const prepareChart = (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (!tab) return;
    const topic = document.getElementById(tab.getAttribute('aria-controls'));
    const image = topic?.querySelector('.outcome-exhibit');
    if (image) image.loading = 'eager';
  };
  pills?.addEventListener('pointerdown', prepareChart);
  pills?.addEventListener('focusin', prepareChart);
  if (!navigator.connection?.saveData && matchMedia('(hover: hover)').matches) {
    pills?.addEventListener('pointerover', prepareChart);
  }

  // Native lazy loading can fetch several rows of logos on first paint.
  // Observe the fixed-size tiles so the grid still reserves its full height.
  if (!('IntersectionObserver' in window)) return;
  document.addEventListener('includes:loaded', () => {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const tile = entry.target;
        tile.querySelector('img').hidden = false;
        tile.removeAttribute('aria-label');
        observer.unobserve(tile);
      }
    }, { rootMargin: '400px 0px' });
    for (const image of document.querySelectorAll('#institution-logos img')) {
      if (image.complete && image.naturalWidth) continue;
      const tile = image.closest('.logo-tile');
      // Keep the institution name available to screen readers before scrolling.
      tile.setAttribute('aria-label', image.alt);
      image.hidden = true;
      observer.observe(tile);
    }
  }, { once: true });
})();
