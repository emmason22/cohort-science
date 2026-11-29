if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

const navigation = performance.getEntriesByType('navigation')[0];
if (navigation?.type === 'reload' &&
    (location.hash === '#dashboard-preview' || /^#example-[1-8]$/.test(location.hash))) {
  const cleanUrl = new URL(location.href);
  cleanUrl.hash = '';
  history.replaceState(history.state, '', cleanUrl);
}

const openAtHero = () => {
  if (!location.hash) window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
};

openAtHero();
window.addEventListener('pageshow', openAtHero);

for (const frame of document.querySelectorAll('.outcome-frame')) {
  frame.addEventListener('load', () => {
    const body = frame.contentDocument?.body;
    if (!body) return;

    const style = frame.contentDocument.createElement('style');
    style.textContent = `
      body, button, select, input { font-family: Inter, Arial, sans-serif !important; }
      body { background: #fff !important; }
      button, select, input { letter-spacing: normal; }
    `;
    frame.contentDocument.head?.append(style);

    if (window.matchMedia('(max-width: 780px)').matches && frame.title.includes('Seniority Shift')) {
      const clusterInputs = Array.from(body.querySelectorAll('#ddClusterMenu input[type="checkbox"]'));
      for (const input of clusterInputs.slice(1)) input.checked = false;
      if (clusterInputs.length) frame.contentWindow?.onClusterCheck?.(clusterInputs[0]);
    }

    const resize = () => {
      const height = Math.ceil(body.getBoundingClientRect().height);
      if (height > 0 && frame.height !== String(height)) frame.height = height;
    };
    const observer = new ResizeObserver(resize);
    observer.observe(body);
    resize();
    window.connectOutcomeChart?.(frame);
  }, { once: true });
}

const reportCarousel = document.querySelector('.hero-report-grid');
const reportPrevious = document.querySelector('[data-report-previous]');
const reportNext = document.querySelector('[data-report-next]');

if (reportCarousel && reportPrevious && reportNext) {
  const reportSlides = Array.from(reportCarousel.querySelectorAll('.hero-report'));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let activeReport = 0;
  let scrollTimer;
  let coverEntrance = [];

  const setActiveReport = () => {
    reportSlides.forEach((slide, index) => slide.classList.toggle('is-active', index === activeReport));
  };

  const getVisibleReportCount = () => {
    const firstSlide = reportSlides[0];
    if (!firstSlide) return 1;
    const styles = getComputedStyle(reportCarousel);
    const gap = parseFloat(styles.columnGap) || 0;
    const slideWidth = firstSlide.getBoundingClientRect().width;
    return Math.max(1, Math.floor((reportCarousel.clientWidth + gap + 1) / (slideWidth + gap)));
  };

  const getLastReportIndex = () => Math.max(0, reportSlides.length - getVisibleReportCount());

  const showReport = (index, behavior = 'smooth') => {
    coverEntrance.forEach((animation) => animation.cancel());
    coverEntrance = [];
    const lastIndex = getLastReportIndex();
    activeReport = index < 0 ? lastIndex : index > lastIndex ? 0 : index;
    setActiveReport();
    reportCarousel.scrollTo({
      left: reportSlides[activeReport].offsetLeft,
      behavior: reducedMotion.matches ? 'instant' : behavior
    });
  };

  const syncReportPosition = () => {
    window.clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(() => {
      const closestIndex = reportSlides.reduce((closest, slide, index) => (
        Math.abs(slide.offsetLeft - reportCarousel.scrollLeft)
          < Math.abs(reportSlides[closest].offsetLeft - reportCarousel.scrollLeft)
          ? index
          : closest
      ), 0);
      activeReport = Math.min(closestIndex, getLastReportIndex());
      setActiveReport();
    }, 120);
  };

  setActiveReport();
  if (!reducedMotion.matches) {
    coverEntrance = reportSlides.slice(0, Math.max(2, getVisibleReportCount())).flatMap((slide, index) => {
      const cover = slide.querySelector('img');
      if (!cover?.animate) return [];
      return [cover.animate(
        [
          { opacity: 0, transform: `translate(${index ? 12 : -8}px, 16px) rotate(${index ? 3 : -2}deg) scale(.94)` },
          { opacity: 1, transform: index ? 'rotate(1.25deg) scale(.985)' : 'none' }
        ],
        { duration: 680, delay: index * 100, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }
      )];
    });
  }

  reportPrevious.addEventListener('click', () => showReport(activeReport - 1));
  reportNext.addEventListener('click', () => showReport(activeReport + 1));
  reportCarousel.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    showReport(activeReport + (event.key === 'ArrowRight' ? 1 : -1));
  });
  reportCarousel.addEventListener('scroll', syncReportPosition, { passive: true });
  window.addEventListener('resize', () => showReport(Math.min(activeReport, getLastReportIndex()), 'auto'));

}

const reduceRevealMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if (!reduceRevealMotion.matches && 'IntersectionObserver' in window && 'animate' in Element.prototype) {
  const revealTargets = document.querySelectorAll([
    '.outcomes-why .container',
    '.outcome-demo .outcomes-eyebrow',
    '.outcome-demo .container > h2',
    '.outcome-demo-intro',
    '.outcome-topic > summary',
    '.outcome-methodology',
    '.outcomes-coverage .outcomes-eyebrow',
    '.outcomes-coverage h2',
    '.coverage-intro',
    '.outcome-logo-grid',
    '.outcome-logo-actions',
    '.outcomes-conversion .container > div'
  ].join(', '));
  const pending = new Set();
  const show = (target, animate, delay = 0) => {
    observer.unobserve(target);
    pending.delete(target);
    const why = target.closest('.outcomes-why');
    const wasPending = target.classList.contains('is-scroll-reveal-pending');
    target.classList.remove('is-scroll-reveal-pending');
    if (!animate || (!wasPending && !why)) return;

    if (why) {
      why.classList.add('why-background-in');
      return;
    }
    target.animate(
      [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { delay, duration: 460, easing: 'cubic-bezier(.22,.68,.25,1)', fill: 'backwards' }
    );
  };
  const observer = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting).forEach(({target}, index) => {
      show(target, !reduceRevealMotion.matches, Math.min(index, 3) * 65);
    });
  }, { rootMargin: '0px 0px -24px 0px' });

  for (const target of revealTargets) {
    if (target.getBoundingClientRect().top >= window.innerHeight) {
      target.classList.add('is-scroll-reveal-pending');
      pending.add(target);
      observer.observe(target);
    } else if (target.closest('.outcomes-why')) {
      observer.observe(target);
    }
  }

  document.addEventListener('focusin', (event) => {
    const target = event.target.closest('.is-scroll-reveal-pending');
    if (target) show(target, false);
  });
  reduceRevealMotion.addEventListener('change', () => {
    if (!reduceRevealMotion.matches) return;
    pending.forEach((target) => show(target, false));
    observer.disconnect();
  });
}

function revealWhenVisible(element, reveal) {
  if (!('IntersectionObserver' in window)) {
    reveal();
    return () => {};
  }
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    if (!reduceRevealMotion.matches) reveal();
  }, { threshold: .15 });
  observer.observe(element);
  return () => observer.disconnect();
}

const clientIdentification = document.querySelector('#outcomes-client-identification');
if (clientIdentification) {
  const pageParameters = new URLSearchParams(location.search);
  const clientName = pageParameters.get('client')?.trim().slice(0, 80);
  if (clientName) {
    const auditPeriod = pageParameters.get('period')?.trim().slice(0, 40)
      || new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(new Date());
    clientIdentification.textContent = `Prepared for ${clientName} · ${auditPeriod}`;
    clientIdentification.hidden = false;
  }
}

const topics = Array.from(document.querySelectorAll('.outcome-topic'));
if (topics.length) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const featured = document.getElementById('example-6');
  let featuredOpening = false;
  for (const topic of topics) {
    const question = topic.querySelector('.outcome-question-card');
    const full = question.querySelector('.question-full');
    const typed = question.querySelector('.question-typed');
    const letters = Array.from(full.textContent);
    let cancelVisibility = () => {};
    let typingFrame;
    let topicAnimations = [];

    const restoreQuestion = () => {
      cancelVisibility();
      cancelAnimationFrame(typingFrame);
      full.classList.remove('is-typing');
      typed.textContent = '';
    };

    topic.addEventListener('exhibit-motion-start', () => {
      restoreQuestion();
      topicAnimations.forEach((animation) => animation.finish());
      topicAnimations = [];
    });

    topic.addEventListener('toggle', () => {
      topicAnimations.forEach((animation) => animation.cancel());
      topicAnimations = [];
      restoreQuestion();
      if (!topic.open) {
        if (location.hash === '#' + topic.id && !topics.some((item) => item.open)) {
          history.replaceState(null, '', '#dashboard-preview');
        }
        return;
      }

      if (topic === featured && featuredOpening) featuredOpening = false;
      else history.replaceState(null, '', '#' + topic.id);
      const cards = topic.querySelector('.outcome-topic-grid');
      if (!reduceMotion.matches && cards.animate) {
        topicAnimations.push(cards.animate(
            [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }],
            { duration: 240, easing: 'ease-out' }
          ));
        cancelVisibility = revealWhenVisible(question, () => {
          if (!topic.open) return;
          full.classList.add('is-typing');
          topic.querySelectorAll('.outcome-response > h3, .outcome-finding, .outcome-answer-stat')
            .forEach((finding, index) => topicAnimations.push(finding.animate(
              [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }],
              { duration: 280, delay: 125 + index * 85, easing: 'ease-out', fill: 'backwards' }
            )));
          const start = performance.now();
          const duration = Math.min(1250, Math.max(450, letters.length * 18));
          const type = (now) => {
            if (now >= start + duration || reduceMotion.matches || !topic.open) {
              restoreQuestion();
              return;
            }
            const length = Math.max(1, Math.floor((now - start) / duration * letters.length));
            typed.textContent = letters.slice(0, length).join('');
            typingFrame = requestAnimationFrame(type);
          };
          typingFrame = requestAnimationFrame(type);
        });
      }

      const chartWindow = topic.querySelector('iframe')?.contentWindow;
      if (chartWindow) requestAnimationFrame(() => chartWindow.dispatchEvent(new Event('resize')));
    });
  }

  const openLinkedTopic = () => {
    const topic = topics.find((item) => '#' + item.id === location.hash);
    if (!topic) return;
    topic.open = true;
    requestAnimationFrame(() => topic.scrollIntoView({ block: 'start' }));
  };
  window.addEventListener('hashchange', openLinkedTopic);
  openLinkedTopic();
  if (featured && (!location.hash || location.hash === '#dashboard-preview')) {
    featuredOpening = true;
    featured.open = true;
  }
}

const methodology = document.querySelector('.outcome-methodology');
const flow = methodology?.querySelector('.methodology-flow');
if (flow) {
  let cancelVisibility = () => {};
  let flowAnimations = [];
  methodology.addEventListener('toggle', () => {
    cancelVisibility();
    flowAnimations.forEach((animation) => animation.cancel());
    flowAnimations = [];
    if (!methodology.open || reduceRevealMotion.matches || !flow.animate) return;

    cancelVisibility = revealWhenVisible(flow, () => {
      if (!methodology.open) return;
      const show = (selector, delay) => flow.querySelector(selector).animate(
        [{ opacity: 0 }, { opacity: 1 }],
        { delay, duration: 180, easing: 'ease-out', fill: 'backwards' }
      );
      flowAnimations = [
        show('.flow-sources', 0),
        show('.flow-engine', 385),
        show('.flow-outputs', 740),
        ...Array.from(flow.querySelectorAll('.flow-connectors path'), (path, index) => {
          const length = path.getTotalLength();
          const delay = index < 6 ? 90 + index * 25 : 490 + (index - 6) * 30;
          return path.animate(
            [
              { strokeDasharray: String(length), strokeDashoffset: length },
              { strokeDasharray: String(length), strokeDashoffset: 0 }
            ],
            { delay, duration: 290, easing: 'ease-out', fill: 'backwards' }
          );
        })
      ];
    });
  });
}

const logoGrid = document.querySelector('#institution-logos');
const logoToggle = document.querySelector('#institution-logos-toggle');

if (logoGrid && logoToggle && logoGrid.children.length > 36) {
  const logoScaleOverrides = new Map([
    ['075-166027_harvard-business-school.png', 1.35],
    ['153-190150_columbia-business-school.png', 1.5],
    ['056-130794_yale-school-of-management.png', 1.45],
    ['178-234076_darden-school-of-business.png', 1.22],
    ['154-190415_cornell-sc-johnson-college-of-business.png', 1.18],
    ['072-152080_mendoza-college-of-business.png', 1.45],
    ['161-199120_unc-kenan-flagler-business-school.png', 1.4],
    ['167-221999_owen-graduate-school-of-management.png', 1.3],
    ['071-151351_kelley-school-of-business.png', 1.3],
    ['058-131496_mcdonough-school-of-business.png', 1.4],
    ['171-228778_mccombs-school-of-business.png', 1.2],
    ['064-139755_scheller-college-of-business.png', 1.25],
    ['088-204796_max-m-fisher-college-of-business.png', 1.3],
    ['135-160755_a-b-freeman-school-of-business.png', 1.35]
  ]);
  const fitLogoToTile = (image) => {
    const tile = image.closest('.logo-tile');
    if (!tile || tile.hidden) return;
    const filename = image.src.split('/').pop().split('?')[0];
    const preferredScale = logoScaleOverrides.get(filename) || 1;
    tile.style.setProperty('--logo-scale', preferredScale);
    requestAnimationFrame(() => {
      const tileRect = tile.getBoundingClientRect();
      const imageRect = image.getBoundingClientRect();
      if (!tileRect.width || !tileRect.height || !imageRect.width || !imageRect.height) return;
      const availableWidth = Math.max(1, tile.clientWidth - 20);
      const availableHeight = Math.max(1, tile.clientHeight - 16);
      const fitRatio = Math.min(1, availableWidth / imageRect.width, availableHeight / imageRect.height);
      const safeScale = Math.max(.5, Math.floor(preferredScale * fitRatio * 100) / 100);
      tile.style.setProperty('--logo-scale', safeScale);
    });
  };
  const classifyLogo = (image) => {
    const tile = image.closest('.logo-tile');
    if (!tile || !image.naturalWidth || !image.naturalHeight) return;
    const aspectRatio = image.naturalWidth / image.naturalHeight;
    tile.classList.remove('logo-tile--compact', 'logo-tile--wide', 'logo-tile--ultrawide');
    if (aspectRatio >= 5) tile.classList.add('logo-tile--ultrawide');
    else if (aspectRatio >= 3) tile.classList.add('logo-tile--wide');
    else if (aspectRatio <= 1.15) tile.classList.add('logo-tile--compact');
    fitLogoToTile(image);
  };
  for (const image of logoGrid.querySelectorAll('img')) {
    if (image.complete) classifyLogo(image);
    else image.addEventListener('load', () => classifyLogo(image), { once: true });
  }

  const logoItems = Array.from(logoGrid.children);
  const logoName = (logo) => logo.querySelector('img')?.src.split('/').pop().split('?')[0] || '';
  const logoHash = (name) => {
    let hash = 2166136261;
    for (let index = 0; index < name.length; index += 1) {
      hash ^= name.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  };
  logoItems.sort((a, b) => {
    return logoHash(logoName(a)) - logoHash(logoName(b));
  });
  for (const logo of logoItems) logoGrid.append(logo);

  let logoResizeTimer;
  window.addEventListener('resize', () => {
    window.clearTimeout(logoResizeTimer);
    logoResizeTimer = window.setTimeout(() => {
      for (const image of logoGrid.querySelectorAll('img')) fitLogoToTile(image);
    }, 120);
  });

  const mobileLogoQuery = window.matchMedia('(max-width: 600px)');
  const getVisibleLogoLimit = () => mobileLogoQuery.matches ? 12 : 36;

  const setLogoGridExpanded = (expanded) => {
    const visibleLogoLimit = getVisibleLogoLimit();
    for (const [index, logo] of Array.from(logoGrid.children).entries()) {
      logo.hidden = !expanded && index >= visibleLogoLimit;
    }
    logoToggle.setAttribute('aria-expanded', String(expanded));
    logoToggle.textContent = expanded ? 'View fewer' : 'View more';
    if (expanded) {
      requestAnimationFrame(() => {
        for (const image of logoGrid.querySelectorAll('img')) fitLogoToTile(image);
      });
    }
  };

  setLogoGridExpanded(false);
  logoToggle.hidden = false;
  mobileLogoQuery.addEventListener('change', () => {
    if (logoToggle.getAttribute('aria-expanded') !== 'true') setLogoGridExpanded(false);
  });
  logoToggle.addEventListener('click', () => {
    const expanded = logoToggle.getAttribute('aria-expanded') !== 'true';
    const firstExtraLogo = Array.from(logoGrid.children)[getVisibleLogoLimit()];
    setLogoGridExpanded(expanded);
    if (expanded && firstExtraLogo) {
      firstExtraLogo.tabIndex = -1;
      firstExtraLogo.focus();
    }
  });
}
