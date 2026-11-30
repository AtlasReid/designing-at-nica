(() => {
  if (document.body.classList.contains('prototype-window')) return;

  const wideEnough = window.matchMedia('(width >= 70rem)');
  const header = document.querySelector('.site-header');
  const sections = [...document.querySelectorAll('[data-prototype-section]')].map(section => ({
    section,
    live: [...section.querySelectorAll(':scope > [data-prototype-live]')],
  }));
  let pending;

  function updateLayout() {
    pending = 0;
    if (!wideEnough.matches) {
      for (const { section } of sections) section.removeAttribute('data-prototype-short');
      return;
    }

    const clearance = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const availableHeight = document.documentElement.clientHeight - header.getBoundingClientRect().height - clearance;
    const focusedSection = document.activeElement.closest('[data-prototype-live]')?.closest('[data-prototype-section]');

    // Measure the unscaled, interactive layouts together before swapping any of them.
    document.body.classList.add('prototype-measuring');
    const fits = sections.map(({ live }) => {
      const first = live[0].getBoundingClientRect();
      const last = live.at(-1).getBoundingClientRect();
      return last.bottom - first.top <= availableHeight;
    });
    document.body.classList.remove('prototype-measuring');

    sections.forEach(({ section }, index) => {
      section.toggleAttribute('data-prototype-short', !fits[index]);
      if (!fits[index] && section === focusedSection) {
        section.querySelector('.prototype-window-link').focus({ preventScroll: true });
      }
    });
  }

  function scheduleLayout() {
    if (!pending) pending = requestAnimationFrame(updateLayout);
  }

  window.addEventListener('resize', scheduleLayout, { passive: true });
  document.fonts?.ready.then(scheduleLayout);
  updateLayout();
})();
