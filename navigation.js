const nav = document.querySelector('.site-nav');
const disclosure = nav.querySelector('.nav-disclosure');
const toggle = disclosure.querySelector('summary');
const header = nav.closest('.site-header');
const page = document.documentElement;
const copyrightYear = document.querySelector('[data-copyright-year]');
if (copyrightYear) copyrightYear.textContent = new Date().getFullYear();

const links = nav.querySelectorAll('a');
const projects = [...nav.querySelectorAll('.nav-project-links a')].map(link => {
  const start = document.getElementById(link.hash.slice(1));
  const article = link.dataset.project ? document.getElementById(link.dataset.project) : start;
  return { start, article };
});
let currentProject;
let endProject = null;
let previousTop = window.scrollY;
let pendingUpdate = false;

function setCurrentProject(project) {
  if (project === currentProject) return;
  currentProject = project;

  for (const link of links) {
    if (project && project.id === (link.dataset.project ?? link.hash.slice(1))) {
      link.setAttribute('aria-current', 'location');
    } else {
      link.removeAttribute('aria-current');
    }
  }
}

function isAtPageEnd() {
  return window.scrollY > 0 && window.scrollY + page.clientHeight >= page.scrollHeight - 1;
}

function updateFromScroll() {
  pendingUpdate = false;
  if (window.scrollY < previousTop) endProject = null;
  previousTop = window.scrollY;
  if (isAtPageEnd()) {
    setCurrentProject(endProject ?? projects.at(-1).article);
    return;
  }

  const readingLine = header.getBoundingClientRect().bottom + 24;
  let project = null;
  for (const { start, article } of projects) {
    if (start.getBoundingClientRect().top > readingLine) break;
    if (article.getBoundingClientRect().bottom >= readingLine) {
      project = article;
      break;
    }
  }
  setCurrentProject(project);
}

function scheduleUpdate() {
  if (pendingUpdate) return;
  pendingUpdate = true;
  requestAnimationFrame(updateFromScroll);
}

function updateFromAnchor() {
  // Short projects near the footer can share the same final scroll position.
  const target = document.getElementById(location.hash.slice(1));
  const inset = parseFloat(getComputedStyle(page).scrollPaddingTop);
  const targetTop = target ? target.getBoundingClientRect().top + window.scrollY - inset : 0;
  const reachesPageEnd = targetTop >= page.scrollHeight - page.clientHeight - 1;
  const anchorProject = projects.find(({ start }) => start === target)?.article ?? target?.closest('.project');
  endProject = reachesPageEnd ? anchorProject ?? null : null;
  scheduleUpdate();
}

nav.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  disclosure.open = false;
  document.getElementById(link.hash.slice(1))?.focus({ preventScroll: true });
  requestAnimationFrame(updateFromAnchor);
});

document.addEventListener('pointerdown', (event) => {
  if (!disclosure.contains(event.target)) disclosure.open = false;
});

disclosure.addEventListener('focusout', (event) => {
  if (event.relatedTarget && !disclosure.contains(event.relatedTarget)) disclosure.open = false;
});

disclosure.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !disclosure.open) return;

  event.preventDefault();
  disclosure.open = false;
  toggle.focus();
});

window.addEventListener('scroll', scheduleUpdate, { passive: true });
window.addEventListener('scrollend', () => {
  if (!isAtPageEnd()) endProject = null;
});
window.addEventListener('resize', scheduleUpdate);
window.addEventListener('hashchange', updateFromAnchor);
window.addEventListener('pageshow', updateFromAnchor);
scheduleUpdate();
