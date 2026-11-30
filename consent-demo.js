(() => {
  const demo = document.querySelector('[data-consent-demo]');
  const scroller = demo.querySelector('[data-consent-scroll]');
  const screens = Object.fromEntries(Array.from(demo.querySelectorAll('[data-screen]'),
    (screen) => [screen.dataset.screen, screen]));
  const orientation = demo.querySelectorAll('[data-orientation]');
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const transitionDuration = 300;
  const routeButtons = Array.from(demo.querySelectorAll('[data-route]'));
  const cards = Array.from(demo.querySelectorAll('[data-consent-card]'), (element) => ({
    element,
    label: element.querySelector('h6').textContent,
    checkbox: element.querySelector('[data-allow]'),
    decision: 'unanswered',
    recordedAt: null,
  }));
  const spacer = demo.querySelector('.consent-scroll-spacer');
  const tabletDisplay = demo.querySelector('[data-tablet-display]');
  const signTrigger = demo.querySelector('[data-open-signature]');
  const signLabel = signTrigger.querySelector('.consent-sign-line > :first-child');
  const signOverlay = demo.querySelector('[data-sign-overlay]');
  const signTitle = demo.querySelector('#consent-signing-title');
  const sampleSignature = demo.querySelector('[data-signature-sample]');
  const browserChrome = demo.querySelector('[data-browser-chrome]');
  const staffToggle = demo.querySelector('[data-staff-toggle]');
  const staffStatus = demo.querySelector('[data-staff-current]');
  const stageNote = demo.querySelector('[data-stage-note]');
  const initialStageNote = stageNote.textContent;
  const submit = demo.querySelector('[data-submit]');
  const preview = demo.querySelector('[data-preview-pdf]');
  const download = demo.querySelector('[data-download-pdf]');
  const receiptPages = demo.querySelector('[data-receipt-pages]');
  const invitationReceipt = demo.querySelector('[data-invitation-receipt]');
  const eventReceipt = demo.querySelector('[data-event-receipt]');
  const emailOptions = eventReceipt.querySelector('details');
  const emailForm = demo.querySelector('[data-email-form]');
  const alternateEmail = emailForm.querySelector('[data-email-alternate]');
  const emailAddress = alternateEmail.querySelector('input');
  const emailStatus = demo.querySelector('[data-email-status]');
  const accountEmail = invitationReceipt.querySelector('strong').textContent;
  let currentScreen = 'form';
  let route = 'email';
  let staffReturn;
  let signatureReady = false;
  let receiptUrl;
  let scrollFrame = 0;
  let movingFrom;

  const signing = window.setupConsentSignature(demo.querySelector('[data-signing]'), (value) => {
    signatureReady = Boolean(value);
    submit.disabled = !signatureReady;
  });

  function stopScroll() {
    cancelAnimationFrame(scrollFrame);
    scrollFrame = 0;
    movingFrom = undefined;
  }

  function animateDisclosure(details) {
    const summary = details.querySelector('summary');
    let animation;
    let expanded = details.open;

    function finish(open) {
      animation?.cancel();
      animation = undefined;
      expanded = open;
      details.open = open;
      delete details.dataset.disclosureMotion;
    }

    summary.addEventListener('click', (event) => {
      stopScroll();
      if (motionPreference.matches) {
        if (animation) finish(expanded);
        return;
      }

      event.preventDefault();
      const start = details.getBoundingClientRect().height;
      expanded = !(animation ? expanded : details.open);
      animation?.cancel();
      details.open = true;
      const border = parseFloat(getComputedStyle(details).borderBlockEndWidth);
      const end = expanded ? details.getBoundingClientRect().height : summary.getBoundingClientRect().height + border;
      details.dataset.disclosureMotion = expanded ? 'opening' : 'closing';
      animation = details.animate({ height: [`${start}px`, `${end}px`] }, {
        duration: transitionDuration,
        easing: 'ease-out',
      });
      animation.onfinish = () => finish(expanded);
    });

    return () => finish(false);
  }

  function showScreen(name, { top = 0, focus = true } = {}) {
    stopScroll();
    for (const [key, screen] of Object.entries(screens)) screen.hidden = key !== name;
    currentScreen = name;
    staffToggle.setAttribute('aria-expanded', String(name === 'staff'));
    staffToggle.textContent = name === 'staff' ? 'Participant view' : 'Staff sign in';
    scroller.scrollTop = top;
    if (focus) screens[name].querySelector('h5').focus({ preventScroll: true });
  }

  function setOrientation(mode) {
    stopScroll();
    demo.dataset.mode = mode;
    for (const button of orientation) button.setAttribute('aria-pressed', String(button.dataset.orientation === mode));
  }

  function setSigningOpen(open, { focus = true } = {}) {
    if (open) stopScroll();
    signOverlay.hidden = !open;
    tabletDisplay.inert = open;
    sampleSignature.hidden = !open;
    if (focus) (open ? signTitle : signTrigger).focus({ preventScroll: true });
  }

  function renderCards(next = cards.find((card) => card.decision === 'unanswered')) {
    let reviewed = 0;
    for (const card of cards) {
      const isAnswered = card.decision !== 'unanswered';
      reviewed += Number(isAnswered);
      card.element.dataset.decision = card.decision;
      card.element.toggleAttribute('data-current', card === next);
      card.checkbox.setAttribute('aria-checked', String(card.decision === 'allowed'));
    }
    return reviewed;
  }

  function centerInScreen(element) {
    const bounds = element.getBoundingClientRect();
    return bounds.top + bounds.height / 2 - scroller.getBoundingClientRect().top;
  }

  function moveTo(element, offset, { from, focus, align = element } = {}) {
    stopScroll();
    const start = scroller.scrollTop;
    const normalHeight = scroller.scrollHeight - spacer.getBoundingClientRect().height;
    const destination = Math.max(0, start + centerInScreen(align) - offset);

    // Keep the same landing position even when the last item is near the end of the form.
    const extra = Math.ceil(Math.max(0, destination + scroller.clientHeight - normalHeight));
    spacer.style.setProperty('--consent-scroll-spacer', `${extra}px`);
    if (focus) element.focus({ preventScroll: true });

    if (motionPreference.matches || Math.abs(destination - start) < 1) {
      scroller.scrollTop = destination;
      return;
    }

    movingFrom = from;
    const started = performance.now();
    function animate(now) {
      const progress = Math.min(1, (now - started) / transitionDuration);
      const eased = 1 - (1 - progress) ** 3;
      scroller.scrollTop = start + (destination - start) * eased;
      if (progress < 1) scrollFrame = requestAnimationFrame(animate);
      else stopScroll();
    }
    scrollFrame = requestAnimationFrame(animate);
  }

  function decide(card, event) {
    if (movingFrom === card) return;
    const anchor = centerInScreen(card.checkbox);
    const focus = event.detail === 0;

    if (card.decision === 'allowed') {
      card.decision = 'unanswered';
      card.recordedAt = null;
      const reviewed = renderCards(card);
      stageNote.textContent = `${card.label} removed. ${reviewed} of ${cards.length} permissions reviewed.`;
      return;
    }

    card.decision = 'allowed';
    card.recordedAt = new Date().toISOString();
    const next = cards.slice(cards.indexOf(card) + 1).find((item) => item.decision === 'unanswered')
      ?? null;
    renderCards(next);

    if (next) {
      stageNote.textContent = `${card.label} selected. Next: ${next.label.toLowerCase()}.`;
      moveTo(next.checkbox, anchor, { from: card, focus });
    } else {
      stageNote.textContent = 'All permissions reviewed. Select the signature field.';
      moveTo(signTrigger, anchor, { from: card, focus, align: signLabel });
    }
  }

  function leaveStaff({ focus = true } = {}) {
    showScreen(staffReturn.name, { top: staffReturn.top, focus: false });
    stageNote.textContent = staffReturn.note;
    if (focus) staffToggle.focus({ preventScroll: true });
  }

  function toggleStaff() {
    if (currentScreen === 'staff') {
      leaveStaff();
      return;
    }

    staffReturn = { name: currentScreen, top: scroller.scrollTop, note: stageNote.textContent };
    showScreen('staff');
    stageNote.textContent = 'Staff can check consent for this sample workshop.';
  }

  function setRoute(next) {
    stopScroll();
    route = next;
    const eventTablet = route === 'tablet';
    if (!eventTablet && currentScreen === 'staff') leaveStaff({ focus: false });
    browserChrome.hidden = eventTablet;
    staffToggle.hidden = !eventTablet;
    invitationReceipt.hidden = eventTablet;
    eventReceipt.hidden = !eventTablet;
    for (const button of routeButtons) button.setAttribute('aria-pressed', String(button.dataset.route === route));
    if (currentScreen === 'receipt') scroller.scrollTop = 0;
  }

  function svgElement(name, attributes) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
    return element;
  }

  function renderReceiptPages(record) {
    const { width, height, logo, pages } = window.getConsentReceiptPages(record);
    const logoSource = `data:image/jpeg;base64,${window.consentReceiptLogo.data}`;
    const previewPages = pages.map(({ description, texts, lines, signature }) => {
      const page = document.createElement('figure');
      page.className = 'consent-pdf-page';
      const canvas = svgElement('svg', {
        viewBox: `0 0 ${width} ${height}`, width, height,
        role: 'img', 'aria-label': `${description} ${texts.map(({ value }) => value).join(' ')}`,
      });
      canvas.append(svgElement('image', { ...logo, href: logoSource }));
      for (const { x1, x2, y, width: weight, tone } of lines) {
        canvas.append(svgElement('line', { x1, x2, y1: y, y2: y, stroke: tone, 'stroke-width': weight }));
      }
      for (const { value, x, y, size, bold, tone } of texts) {
        const item = svgElement('text', { x, y, fill: tone, 'font-size': size, 'font-weight': bold ? 700 : 400 });
        item.textContent = value;
        canvas.append(item);
      }
      if (signature) {
        for (const stroke of signature.strokes) {
          canvas.append(svgElement('polyline', {
            points: stroke.map(({ x, y }) => `${x},${y}`).join(' '), fill: 'none',
            stroke: signature.tone, 'stroke-width': signature.weight,
            'stroke-linecap': 'round', 'stroke-linejoin': 'round',
          }));
        }
      }
      page.append(canvas);
      return page;
    });
    receiptPages.replaceChildren(...previewPages);
  }

  function finish() {
    if (!signatureReady || receiptUrl) return;
    const record = {
      choices: cards.map(({ label, decision, recordedAt }) => ({ label, decision, recordedAt })),
      participantId: 'Participant 001',
      submittedAt: new Date().toISOString(),
    };
    receiptUrl = URL.createObjectURL(window.createConsentReceipt(record));
    preview.href = receiptUrl;
    download.href = receiptUrl;
    renderReceiptPages(record);
    staffStatus.textContent = 'Complete';
    staffStatus.dataset.status = 'complete';
    setSigningOpen(false, { focus: false });
    signing.reset();
    showScreen('receipt');
    stageNote.textContent = 'Your choices and submission times appear in the consent record.';
  }

  function updateEmailField() {
    const useAlternate = emailForm.elements['consent-email-destination'].value === 'other';
    alternateEmail.hidden = !useAlternate;
    emailAddress.disabled = !useAlternate;
    emailStatus.textContent = '';
  }

  function reset({ focus = false } = {}) {
    if (receiptUrl) URL.revokeObjectURL(receiptUrl);
    receiptUrl = undefined;
    preview.removeAttribute('href');
    download.removeAttribute('href');
    receiptPages.replaceChildren();
    signing.reset();
    setSigningOpen(false, { focus: false });
    emailOptions.open = false;
    emailForm.reset();
    updateEmailField();
    for (const card of cards) {
      card.decision = 'unanswered';
      card.recordedAt = null;
    }
    for (const close of resetDisclosures) close();
    spacer.style.removeProperty('--consent-scroll-spacer');
    renderCards();
    staffStatus.textContent = 'Awaiting consent';
    staffStatus.dataset.status = 'pending';
    showScreen('form', { focus });
    stageNote.textContent = initialStageNote;
  }

  const resetDisclosures = Array.from(screens.form.querySelectorAll('details'), animateDisclosure);
  for (const button of orientation) button.addEventListener('click', () => setOrientation(button.dataset.orientation));

  for (const button of routeButtons) {
    button.addEventListener('click', () => {
      if (button.dataset.route !== route) setRoute(button.dataset.route);
    });
  }

  for (const card of cards) {
    card.checkbox.addEventListener('click', (event) => decide(card, event));
  }
  scroller.addEventListener('wheel', stopScroll, { passive: true });
  scroller.addEventListener('touchmove', stopScroll, { passive: true });
  staffToggle.addEventListener('click', toggleStaff);
  demo.querySelector('[data-staff-back]').addEventListener('click', toggleStaff);
  signTrigger.addEventListener('click', () => setSigningOpen(true));
  sampleSignature.addEventListener('click', signing.playSample);
  demo.querySelector('[data-close-signature]').addEventListener('click', () => setSigningOpen(false));
  demo.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || signOverlay.hidden) return;
    event.preventDefault();
    setSigningOpen(false);
  });
  submit.addEventListener('click', finish);
  demo.querySelector('[data-reset]').addEventListener('click', (event) => reset({ focus: event.detail === 0 }));
  renderCards();

  emailForm.addEventListener('change', updateEmailField);
  emailForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const address = emailAddress.disabled ? accountEmail : emailAddress.value.trim();
    emailStatus.textContent = `We sent the PDF to ${address}.`;
  });
})();

(() => {
  document.getElementById('staff-screenshot-note').textContent = document.getElementById('staff-screenshot-caption').textContent;

  for (const expand of document.querySelectorAll('[data-expand-consent-screenshot]')) {
    const dialog = document.getElementById(expand.getAttribute('aria-controls'));
    const viewport = dialog.querySelector('.consent-screenshot-viewport');
    const zoom = dialog.querySelector('[data-consent-screenshot-zoom]');

    expand.addEventListener('click', () => {
      viewport.removeAttribute('data-zoomed');
      zoom.textContent = 'Zoom in';
      dialog.showModal();
      viewport.scrollTo(0, 0);
    });
    zoom.addEventListener('click', () => {
      const zoomed = viewport.toggleAttribute('data-zoomed');
      zoom.textContent = zoomed ? 'Fit to window' : 'Zoom in';
      viewport.scrollTo(0, 0);
    });
    dialog.addEventListener('close', () => expand.focus({ preventScroll: true }));
    expand.hidden = false;
  }
})();
