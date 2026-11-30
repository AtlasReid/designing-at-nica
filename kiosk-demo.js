(() => {
  const demo = document.querySelector('[data-kiosk-demo]');
  if (!demo) return;

  const screens = new Map(
    [...demo.querySelectorAll('[data-kiosk-screen]')].map((screen) => [screen.dataset.kioskScreen, screen])
  );
  const eventDetails = demo.querySelector('[data-kiosk-event-details]');
  for (const slot of demo.querySelectorAll('[data-kiosk-event]')) {
    slot.replaceWith(eventDetails.content.cloneNode(true));
  }
  demo.querySelector('[data-kiosk-tag-workshop]').textContent =
    eventDetails.content.querySelector('.kiosk-event-title').textContent;

  const carousel = demo.querySelector('[data-kiosk-carousel]');
  const slides = [...carousel.querySelectorAll('[data-kiosk-slide]')];
  const slideButtons = [...carousel.querySelectorAll('[data-kiosk-slide-index]')];
  const carouselToggle = carousel.querySelector('[data-kiosk-action="toggle-carousel"]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  for (const [index, slide] of slides.entries()) {
    const title = slide.querySelector('.kiosk-event-title').textContent;
    slideButtons[index].setAttribute('aria-label', `Show ${title}`);
  }

  const clock = carousel.querySelector('[data-kiosk-clock]');
  const kioskTime = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    hour: '2-digit',
    minute: '2-digit',
  });

  const codeInput = demo.querySelector('[data-kiosk-code]');
  const digits = [...demo.querySelectorAll('.kiosk-digit')];
  const keypad = demo.querySelector('.kiosk-keypad');
  const digitKeys = new Map(
    [...keypad.querySelectorAll('[data-kiosk-digit]')].map((button) => [button.dataset.kioskDigit, button])
  );
  const samples = new Map([['173254', true], ['173255', false]]);

  const reviewIntro = demo.querySelector('[data-kiosk-review-intro]');
  const received = demo.querySelector('[data-review-received]');
  const pending = demo.querySelector('[data-review-pending]');
  const photoSummary = demo.querySelector('[data-kiosk-photo-summary]');
  const photoStatus = demo.querySelector('[data-kiosk-photo-status]');
  pending.querySelector('.kiosk-review-ghost').append(
    ...[...received.children].map((row) => {
      const copy = row.cloneNode(true);
      for (const element of copy.querySelectorAll('[data-kiosk-photo-summary], [data-kiosk-photo-status]')) {
        element.removeAttribute('data-kiosk-photo-summary');
        element.removeAttribute('data-kiosk-photo-status');
      }
      copy.querySelector('.kiosk-permission-status').textContent = '?';
      return copy;
    })
  );

  const required = demo.querySelector('[data-kiosk-required]');
  const photography = demo.querySelector('[data-kiosk-photography]');
  const submitConsent = demo.querySelector('[data-kiosk-action="submit-consent"]');

  const policyOverlay = demo.querySelector('[data-kiosk-policy-overlay]');
  const policyTitle = demo.querySelector('#kiosk-policy-title');
  const policyBody = demo.querySelector('[data-kiosk-policy-body]');
  const policyClose = demo.querySelector('[data-kiosk-action="close-policy"]');
  const policies = new Map(
    [...demo.querySelectorAll('[data-kiosk-policy-copy]')].map((template) => [template.dataset.kioskPolicyCopy, template])
  );

  const tag = demo.querySelector('[data-kiosk-tag]');
  const paper = tag.querySelector('.kiosk-tag');
  const tagPhotography = paper.querySelector('[data-kiosk-tag-photo]');
  const printTitle = demo.querySelector('#kiosk-print-title');
  const printStatus = demo.querySelector('[data-kiosk-print-status]');
  const spinner = demo.querySelector('[data-kiosk-spinner]');
  const next = demo.querySelector('[data-kiosk-next]');
  const reprint = screens.get('printing').querySelector('[data-kiosk-action="print"]');

  let current = 'idle';
  let consent = { required: false, photography: false };
  let policyTrigger = null;
  let printTimer;
  let activeFeed;
  let playbackTimer;
  let pressedKey;
  let carouselTimer;
  let activeSlide = 0;
  let carouselPaused = reducedMotion.matches;
  let carouselInView = false;
  let carouselHovered = false;

  function closePolicy(restoreFocus = true) {
    if (policyOverlay.hidden) return;
    policyOverlay.hidden = true;
    screens.get('consent').inert = false;
    if (restoreFocus) policyTrigger?.focus({ preventScroll: true });
    policyTrigger = null;
  }

  function openPolicy(trigger) {
    const policy = policies.get(trigger.dataset.kioskPolicy);
    policyTrigger = trigger;
    policyTitle.textContent = policy.dataset.title;
    policyBody.replaceChildren(policy.content.cloneNode(true));
    policyOverlay.hidden = false;
    policyBody.scrollTop = 0;
    policyTitle.focus({ preventScroll: true });
    screens.get('consent').inert = true;
  }

  function updateClock() {
    const time = kioskTime.format(new Date());
    if (clock.dateTime === time) return;
    clock.dateTime = time;
    clock.textContent = time;
    clock.setAttribute('aria-label', `${time}, local time at the kiosk`);
  }

  function selectSlide(index) {
    slides[activeSlide].hidden = true;
    slideButtons[activeSlide].removeAttribute('aria-current');
    activeSlide = index;
    slides[activeSlide].hidden = false;
    slideButtons[activeSlide].setAttribute('aria-current', 'true');
  }

  function scheduleCarousel() {
    clearTimeout(carouselTimer);
    if (current !== 'idle' || carouselPaused || !carouselInView || carouselHovered || document.hidden) return;
    carouselTimer = setTimeout(() => {
      selectSlide((activeSlide + 1) % slides.length);
      scheduleCarousel();
    }, 5500);
  }

  function setCarouselPaused(paused) {
    carouselPaused = paused;
    carouselToggle.toggleAttribute('data-paused', paused);
    carouselToggle.setAttribute('aria-label', paused ? 'Play carousel' : 'Pause carousel');
    scheduleCarousel();
  }

  function stopPlayback() {
    clearTimeout(playbackTimer);
    pressedKey?.removeAttribute('data-pressing');
    pressedKey = undefined;
  }

  function showScreen(name) {
    clearTimeout(printTimer);
    activeFeed = undefined;
    stopPlayback();
    closePolicy(false);
    if (current !== name) screens.get(current).hidden = true;
    current = name;
    const screen = screens.get(name);
    screen.hidden = false;
    screen.scrollTop = 0;
    if (name === 'consent') screen.querySelector('.kiosk-scroll').scrollTop = 0;
    screen.querySelector('.kiosk-heading').focus({ preventScroll: true });
    if (name === 'idle') updateClock();
    scheduleCarousel();
  }

  function setCode(value) {
    codeInput.value = value;
    digits.forEach((cell, index) => {
      cell.textContent = value[index] ?? '';
    });
  }

  function enterCode() {
    setCode('');
    showScreen('code');
  }

  function checkCode(value) {
    if (current !== 'code') return;

    const code = value.replace(/\D/g, '').slice(0, digits.length);
    setCode(code);
    if (code.length < digits.length) return;

    if (!samples.has(code)) {
      showScreen('invalid');
      return;
    }

    const provided = samples.get(code);
    consent = { required: provided, photography: provided };
    showScreen('event');
  }

  function playSample(code) {
    enterCode();
    keypad.scrollIntoView({ block: 'nearest' });
    let index = 0;

    function pressDigit() {
      pressedKey = digitKeys.get(code[index]);
      pressedKey.setAttribute('data-pressing', '');
      index += 1;
      setCode(code.slice(0, index));

      playbackTimer = setTimeout(() => {
        pressedKey.removeAttribute('data-pressing');
        pressedKey = undefined;
        if (index === code.length) {
          checkCode(code);
        } else {
          playbackTimer = setTimeout(pressDigit, 90);
        }
      }, 220);
    }

    playbackTimer = setTimeout(pressDigit, 300);
  }

  function scanSample() {
    if (current === 'code') {
      checkCode('173254');
      return;
    }
    enterCode();
    playbackTimer = setTimeout(() => checkCode('173254'), 450);
  }

  function showReview() {
    received.hidden = !consent.required;
    pending.hidden = consent.required;
    reviewIntro.textContent = consent.required
      ? 'You are checked in and your consent is complete.'
      : 'You are checked in, but your consent is incomplete.';
    photoSummary.textContent = consent.photography
      ? 'You agreed to be photographed for public event materials.'
      : 'You did not agree to be photographed.';
    photoStatus.textContent = consent.photography ? '✓' : '–';
    photoStatus.setAttribute('aria-label', consent.photography ? 'Consent given' : 'Consent not given');
    showScreen('review');
  }

  function continueReview() {
    if (consent.required) {
      printTag();
      return;
    }
    required.checked = false;
    photography.checked = false;
    submitConsent.disabled = true;
    showScreen('consent');
  }

  function saveConsent() {
    if (!required.checked) return;
    consent = { required: true, photography: photography.checked };
    showScreen('thanks');
  }

  function finishPrinting() {
    spinner.hidden = true;
    printTitle.textContent = 'Collect your badge';
    printStatus.textContent = 'Take the badge from the slot and wear it where it is easy to see.';
    reprint.disabled = false;
    next.disabled = false;
  }

  function printTag() {
    tag.hidden = true;
    tag.toggleAttribute('data-photo-consent', consent.photography);
    tagPhotography.textContent = consent.photography ? 'Photography permitted' : 'No photography';
    reprint.disabled = true;
    next.disabled = true;
    spinner.hidden = false;
    printTitle.textContent = 'Printing your badge';
    printStatus.textContent = 'The badge is moving through the printer.';
    showScreen('printing');
    printTimer = setTimeout(() => {
      tag.hidden = false;
      const feed = paper.getAnimations().find((animation) => animation.animationName === 'kiosk-tag-feed');
      if (!feed) {
        finishPrinting();
        return;
      }

      activeFeed = feed;
      function finishCurrentFeed() {
        if (activeFeed !== feed) return;
        activeFeed = undefined;
        finishPrinting();
      }
      feed.finished.then(finishCurrentFeed, finishCurrentFeed);
    }, 450);
  }

  function reset() {
    consent = { required: false, photography: false };
    required.checked = false;
    photography.checked = false;
    submitConsent.disabled = true;
    setCode('');
    selectSlide(0);
    showScreen('idle');
  }

  const actions = {
    reset,
    'enter-code': enterCode,
    scan: scanSample,
    backspace: () => {
      stopPlayback();
      setCode(codeInput.value.slice(0, -1));
    },
    'confirm-event': showReview,
    'continue-review': continueReview,
    'submit-consent': saveConsent,
    'review-consent': showReview,
    'close-policy': () => closePolicy(),
    'toggle-carousel': () => setCarouselPaused(!carouselPaused),
    print: printTag,
  };

  demo.addEventListener('click', (event) => {
    if (event.target === policyOverlay) closePolicy();
    const button = event.target.closest('button');
    if (!button || button.disabled) return;

    if (button.hasAttribute('data-kiosk-digit')) {
      stopPlayback();
      checkCode(codeInput.value + button.dataset.kioskDigit);
    } else if (button.hasAttribute('data-kiosk-sample')) {
      playSample(button.dataset.kioskSample);
    } else if (button.hasAttribute('data-kiosk-slide-index')) {
      selectSlide(Number(button.dataset.kioskSlideIndex));
      setCarouselPaused(true);
    } else if (button.hasAttribute('data-kiosk-policy')) {
      openPolicy(button);
    } else {
      actions[button.dataset.kioskAction]?.();
    }
  });

  codeInput.addEventListener('input', () => {
    stopPlayback();
    checkCode(codeInput.value);
  });
  required.addEventListener('change', () => {
    submitConsent.disabled = !required.checked;
  });

  carousel.addEventListener('focusin', (event) => {
    if (event.target.hasAttribute('data-kiosk-slide-index')) setCarouselPaused(true);
  });
  carousel.addEventListener('mouseenter', () => {
    carouselHovered = true;
    scheduleCarousel();
  });
  carousel.addEventListener('mouseleave', () => {
    carouselHovered = false;
    scheduleCarousel();
  });
  new IntersectionObserver(([entry]) => {
    carouselInView = entry.intersectionRatio >= .25;
    scheduleCarousel();
  }, { threshold: .25 }).observe(carousel);
  reducedMotion.addEventListener('change', (event) => {
    if (event.matches) setCarouselPaused(true);
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && current === 'idle') updateClock();
    scheduleCarousel();
  });

  demo.addEventListener('keydown', (event) => {
    if (policyOverlay.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closePolicy();
    } else if (event.key === 'Tab') {
      const active = document.activeElement;
      if (event.shiftKey && (active === policyTitle || active === policyClose)) {
        event.preventDefault();
        policyBody.focus();
      } else if (!event.shiftKey && active === policyBody) {
        event.preventDefault();
        policyClose.focus();
      }
    }
  });

  setCarouselPaused(carouselPaused);
  updateClock();
  setInterval(() => {
    if (current === 'idle' && !document.hidden) updateClock();
  }, 10000);

  const stage = demo.querySelector('[data-kiosk-demo-stage]');
  const scaleNote = demo.querySelector('[data-kiosk-scale-note]');
  let appliedScale;

  function fitStage() {
    const minimumWidth = parseFloat(getComputedStyle(stage).minInlineSize);
    const scale = Math.min(1, demo.getBoundingClientRect().width / minimumWidth);
    if (!Number.isFinite(scale) || scale <= 0 || scale === appliedScale) return;

    stage.style.setProperty('--kiosk-scale', scale);
    scaleNote.hidden = scale === 1;
    appliedScale = scale;
  }

  demo.hidden = false;
  fitStage();
  new ResizeObserver(() => requestAnimationFrame(fitStage)).observe(demo);
})();
