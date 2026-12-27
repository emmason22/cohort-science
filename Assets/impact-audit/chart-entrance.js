(() => {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;

  for (const topic of document.querySelectorAll('.impact-audit .outcome-topic')) {
    const image = topic.querySelector('.outcome-exhibit');
    if (!image) continue;
    let visible = false;
    let played = false;
    let animation;

    const reveal = () => {
      if (!topic.open || !visible || played || motion.matches) return;
      played = true;
      animation = image.animate(
        [{ opacity: .88, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 500, easing: 'cubic-bezier(.2,.7,.2,1)' }
      );
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      reveal();
    }, { threshold: .08 });
    observer.observe(image);
    topic.addEventListener('toggle', () => {
      if (!topic.open) {
        animation?.cancel();
        played = false;
      } else {
        reveal();
      }
    });
    motion.addEventListener('change', () => {
      if (motion.matches) animation?.cancel();
    });
  }
})();
