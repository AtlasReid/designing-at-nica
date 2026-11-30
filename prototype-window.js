(() => {
  const prototype = new URLSearchParams(window.location.search).get('prototype');
  const section = [...document.querySelectorAll('[data-prototype-section]')]
    .find((candidate) => candidate.dataset.prototypeSection === prototype);

  if (section) {
    mountPrototype(section);
  } else {
    document.addEventListener('click', openPrototypeWindow);
  }

  function openPrototypeWindow(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a.prototype-window-link');
    if (!link) return;

    const popup = window.open('', '_blank', 'popup,width=1280,height=960');
    if (!popup) return; // The link can still open the standalone version in a new tab.

    try {
      popup.opener = null;
      popup.location.replace(link.href);
      event.preventDefault();
    } catch {
      popup.close();
    }
  }

  function mountPrototype(section) {
    const heading = document.getElementById(section.getAttribute('aria-labelledby'));
    const title = section.dataset.prototypeSection === 'validate'
      ? 'Validate with Voice®'
      : heading?.textContent.trim() || 'Interactive prototype';
    document.title = `${title} · Designing at NICA`;

    // The on-paper kiosk preview inherits these colours from the full case study.
    if (section.dataset.prototypeSection === 'kiosk') {
      const style = getComputedStyle(section);
      for (const property of ['--kiosk-photo-permitted', '--kiosk-photo-declined']) {
        section.style.setProperty(property, style.getPropertyValue(property));
      }
    }

    const main = document.createElement('main');
    main.className = 'prototype-window-main';
    main.setAttribute('aria-label', title);
    const viewport = document.createElement('div');
    viewport.className = 'prototype-window-viewport';
    main.append(viewport);

    document.body.classList.add('prototype-window');
    document.body.prepend(main);
    section.classList.add('prototype-window-stage');
    viewport.append(section);

    function fit() {
      const { offsetWidth, offsetHeight } = section;
      if (!offsetWidth || !offsetHeight) return;

      const scale = Math.min(1, viewport.clientWidth / offsetWidth, viewport.clientHeight / offsetHeight);
      if (scale <= 0) return;

      const fittedScale = String(Math.floor(scale * 10000) / 10000);
      if (section.style.getPropertyValue('--prototype-window-scale') !== fittedScale) {
        section.style.setProperty('--prototype-window-scale', fittedScale);
      }
    }

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(viewport);
    observer.observe(section);
  }
})();
