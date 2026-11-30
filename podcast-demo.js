(() => {
  const demo = document.querySelector('[data-podcast-demo]');
  if (!demo) return;

  const feeds = {
    stocks: [
      {
        id: 'warmer-homes',
        title: 'Warmer homes, lower energy use',
        company: 'Alderwick Homes',
        source: 'Longevity Index · AI-curated example',
        summary: 'A home retrofit concept pairs better insulation with simple heating controls, helping older residents stay comfortable while using less energy.',
      },
      {
        id: 'hearing-everyday',
        title: 'Hearing care that fits everyday life',
        company: 'Clearwell Hearing',
        source: 'Longevity Index · NICA editorial example',
        summary: 'A hearing care concept brings appointments into familiar places and lets people try devices in the settings where they need them most.',
      },
    ],
    innovations: [
      {
        id: 'community-heat',
        title: 'Cooler streets for longer lives',
        source: 'Innovation · NICA editorial example',
        summary: 'Trees, shade and somewhere to sit can make everyday journeys easier as summers get hotter.',
        art: 'community-heat.jpg',
        alt: 'A tree-lined high street with a bench and pedestrians in the shade.',
      },
      {
        id: 'circular-tech',
        title: 'Repairable tech for everyday independence',
        source: 'Innovation · AI-curated example',
        summary: 'Replaceable parts can keep useful devices working for longer and cut down on electronic waste.',
        art: 'circular-tech.jpg',
        alt: 'Hands using a screwdriver to repair a small electronic device.',
      },
    ],
  };

  const assetPath = 'assets/podcast/';
  const favouriteKey = 'longevity-lens-favourites';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const audio = demo.querySelector('[data-podcast-audio]');
  const categories = demo.querySelectorAll('[data-podcast-category]');
  const actions = Object.fromEntries([...demo.querySelectorAll('[data-podcast-action]')]
    .map(button => [button.dataset.podcastAction, button]));
  const deck = demo.querySelector('[data-podcast-deck]');
  const lane = demo.querySelector('[data-podcast-lane]');
  const previousPeek = demo.querySelector('[data-podcast-peek="previous"]');
  const nextPeek = demo.querySelector('[data-podcast-peek="next"]');
  const card = demo.querySelector('[data-podcast-card]');
  const art = demo.querySelector('[data-podcast-art]');
  const progress = demo.querySelector('[data-podcast-progress]');
  const time = demo.querySelector('[data-podcast-time]');
  const status = demo.querySelector('[data-podcast-status]');
  const playIcon = demo.querySelector('[data-podcast-play-icon]');
  const pauseIcon = demo.querySelector('[data-podcast-pause-icon]');
  const fit = demo.querySelector('.podcast-fit');
  const phone = demo.querySelector('.podcast-phone');
  const header = document.querySelector('.site-header');

  const favourites = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem(favouriteKey) || '[]');
    if (Array.isArray(saved)) saved.filter(id => typeof id === 'string').forEach(id => favourites.add(id));
  } catch {
    // Local-file browsers may restrict storage. Favourites still work in memory.
  }

  const positions = { stocks: 0, innovations: 0 };
  let category = 'stocks';
  let episode;
  let autoplay = false;
  let drag = null;
  let cardAnimation;
  let phoneScale = 1;

  function fitPhone() {
    const width = demo.clientWidth;
    if (!width) return;

    // Measure the original layout while reserving the scaled space in the page.
    const nativeWidth = `${width}px`;
    if (fit.style.getPropertyValue('--podcast-native-width') !== nativeWidth) {
      fit.style.setProperty('--podcast-native-width', nativeWidth);
    }
    const height = phone.offsetHeight;
    const headerHeight = header?.getBoundingClientRect().height ?? 0;
    const availableHeight = document.documentElement.clientHeight - headerHeight - 16;
    if (!height || availableHeight <= 0) return;

    const scale = Math.min(1, availableHeight / height);
    if (Math.abs(phoneScale - scale) < .0001) return;
    phoneScale = scale;
    fit.style.setProperty('--podcast-fit-scale', phoneScale);
  }

  function formatTime(seconds) {
    const whole = Math.floor(seconds);
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
  }

  function updateTime() {
    const hasDuration = Number.isFinite(audio.duration) && audio.duration > 0;
    const duration = hasDuration ? audio.duration : 0;
    const elapsed = hasDuration ? Math.min(audio.currentTime, duration) : 0;
    progress.disabled = !hasDuration;
    progress.max = duration || 1;
    progress.value = elapsed;
    progress.style.setProperty('--podcast-progress', hasDuration ? `${elapsed / duration * 100}%` : '0%');
    progress.setAttribute('aria-valuetext', hasDuration ? `${formatTime(elapsed)} of ${formatTime(duration)}` : 'Duration unavailable');
    time.textContent = `${formatTime(elapsed)} / ${hasDuration ? formatTime(duration) : '—'}`;
    actions.rewind.setAttribute('aria-disabled', String(elapsed <= 0));
  }

  function updatePlayback() {
    const playing = !audio.paused && !audio.ended;
    actions.play.setAttribute('aria-label', playing ? 'Pause episode' : 'Play episode');
    playIcon.toggleAttribute('hidden', playing);
    pauseIcon.toggleAttribute('hidden', !playing);
  }

  function updateFavourite() {
    actions.favourite.setAttribute('aria-pressed', String(favourites.has(episode.id)));
  }

  async function play() {
    const selected = episode;
    status.textContent = '';
    try {
      await audio.play();
    } catch (error) {
      if (selected === episode && error.name !== 'AbortError') {
        status.textContent = 'Audio could not start. Try pressing play again.';
        updatePlayback();
      }
    }
  }

  function showPeek(peek, neighbour) {
    peek.hidden = !neighbour;
    if (neighbour?.art) {
      peek.style.setProperty('--podcast-peek-art', `url(${assetPath}${neighbour.art})`);
    } else {
      peek.style.removeProperty('--podcast-peek-art');
    }
  }

  function fillCard(target, item) {
    const image = target.querySelector('[data-podcast-art]');
    const company = target.querySelector('[data-podcast-company]');
    target.querySelector('[data-podcast-title]').textContent = item.title;
    target.querySelector('[data-podcast-source]').textContent = item.source;
    target.querySelector('[data-podcast-summary]').textContent = item.summary;
    company.textContent = item.company ?? '';
    company.hidden = !item.company;
    image.hidden = !item.art;
    image.alt = item.alt ?? '';
    if (item.art) image.src = assetPath + item.art;
    else image.removeAttribute('src');
  }

  function showEpisode(direction = 0, keepPlaying = false) {
    const feed = feeds[category];
    const index = positions[category];
    episode = feed[index];
    deck.toggleAttribute('data-has-previous', index > 0);
    showPeek(previousPeek, feed[index - 1]);
    showPeek(nextPeek, feed[index + 1]);
    fillCard(card, episode);
    cardAnimation?.cancel();
    if (direction && !reducedMotion.matches) {
      cardAnimation = lane.animate([
        { transform: `translateX(${direction * 36}px)` },
        { transform: 'translateX(0)' },
      ], { duration: 230, easing: 'ease-out' });
    }

    const atEnd = index === feed.length - 1;
    actions.previous.setAttribute('aria-disabled', String(index === 0));
    actions.next.setAttribute('aria-disabled', String(atEnd));
    actions.skip.setAttribute('aria-disabled', String(atEnd));
    for (const button of categories) {
      button.setAttribute('aria-pressed', String(button.dataset.podcastCategory === category));
    }
    audio.src = `${assetPath}short/${episode.id}.mp3`;
    audio.load();
    updateTime();
    updatePlayback();
    updateFavourite();
    status.textContent = '';
    if (keepPlaying) play();
  }

  function browse(direction, keepPlaying = !audio.paused && !audio.ended) {
    const nextIndex = positions[category] + direction;
    if (nextIndex < 0 || nextIndex >= feeds[category].length) return false;
    positions[category] = nextIndex;
    showEpisode(direction, keepPlaying);
    return true;
  }

  function chooseCategory(nextCategory) {
    if (nextCategory === category) return;
    const direction = nextCategory === 'innovations' ? 1 : -1;
    const keepPlaying = !audio.paused && !audio.ended;
    category = nextCategory;
    showEpisode(direction, keepPlaying);
  }

  function toggleFavourite() {
    const saved = favourites.has(episode.id);
    if (saved) favourites.delete(episode.id);
    else favourites.add(episode.id);
    try {
      localStorage.setItem(favouriteKey, JSON.stringify([...favourites]));
    } catch {
      // Saving to the browser is optional for the prototype.
    }
    updateFavourite();
  }

  const handlers = {
    previous: () => browse(-1),
    next: () => browse(1),
    skip: () => browse(1),
    play: () => audio.paused || audio.ended ? play() : audio.pause(),
    rewind: () => {
      audio.currentTime = Math.max(0, audio.currentTime - 30);
      updateTime();
    },
    favourite: toggleFavourite,
    autoplay: () => {
      autoplay = !autoplay;
      actions.autoplay.setAttribute('aria-checked', String(autoplay));
    },
  };

  demo.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.getAttribute('aria-disabled') === 'true') return;
    if (button.dataset.podcastCategory) chooseCategory(button.dataset.podcastCategory);
    else handlers[button.dataset.podcastAction]?.();
  });

  progress.addEventListener('input', () => {
    audio.currentTime = progress.valueAsNumber;
    updateTime();
  });
  for (const event of ['loadedmetadata', 'timeupdate', 'durationchange', 'seeked']) {
    audio.addEventListener(event, updateTime);
  }
  for (const event of ['play', 'pause', 'emptied']) {
    audio.addEventListener(event, updatePlayback);
  }
  audio.addEventListener('ended', () => {
    if (autoplay && browse(1, true)) return;
    updateTime();
    updatePlayback();
    status.textContent = 'Episode finished.';
  });
  audio.addEventListener('error', () => {
    status.textContent = 'This episode’s audio could not be loaded.';
    updatePlayback();
  });
  art.addEventListener('error', () => { art.hidden = true; });

  deck.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    browse(event.key === 'ArrowRight' ? 1 : -1);
  });
  deck.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    cardAnimation?.cancel();
    drag = { pointer: event.pointerId, x: event.clientX, y: event.clientY };
    deck.setPointerCapture(event.pointerId);
  });
  deck.addEventListener('pointermove', event => {
    if (drag?.pointer !== event.pointerId) return;
    const horizontal = (event.clientX - drag.x) / phoneScale;
    const vertical = (event.clientY - drag.y) / phoneScale;
    if (Math.abs(horizontal) <= Math.abs(vertical) || reducedMotion.matches) return;
    lane.style.setProperty('--podcast-drag', `${Math.max(-72, Math.min(72, horizontal * .55))}px`);
  });

  function clearDrag() {
    drag = null;
    lane.style.removeProperty('--podcast-drag');
  }

  deck.addEventListener('pointerup', event => {
    if (drag?.pointer !== event.pointerId) return;
    const horizontal = (event.clientX - drag.x) / phoneScale;
    const vertical = (event.clientY - drag.y) / phoneScale;
    clearDrag();
    if (Math.abs(horizontal) >= Math.max(42, deck.clientWidth * .15) && Math.abs(horizontal) > Math.abs(vertical) * 1.25) {
      browse(horizontal < 0 ? 1 : -1);
    }
  });
  deck.addEventListener('pointercancel', clearDrag);
  deck.addEventListener('lostpointercapture', clearDrag);

  // Stack hidden copies in the same grid cell so the tallest episode sizes the deck.
  for (const item of Object.values(feeds).flat()) {
    const sizingCard = card.cloneNode(true);
    fillCard(sizingCard, item);
    sizingCard.classList.add('podcast-card-sizing');
    sizingCard.setAttribute('aria-hidden', 'true');
    for (const node of [sizingCard, ...sizingCard.querySelectorAll('*')]) {
      for (const attr of node.getAttributeNames()) {
        if (attr.startsWith('data-podcast-') || attr === 'aria-live') node.removeAttribute(attr);
      }
    }
    lane.append(sizingCard);
  }

  actions.rewind.disabled = false;
  showEpisode();
  demo.hidden = false;
  fitPhone();
  window.addEventListener('resize', fitPhone, { passive: true });
  const fitObserver = new ResizeObserver(fitPhone);
  fitObserver.observe(demo);
  fitObserver.observe(phone);
  if (header) fitObserver.observe(header);
})();
