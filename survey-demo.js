(() => {
  const study = document.querySelector('#ai-survey');
  const app = study?.querySelector('[data-ai-survey]');
  if (!app) return;

  const footer = study.querySelector('[data-as-footer]');
  const screen = app.querySelector('.as-screen');
  const scrollPane = app.querySelector('[data-as-scroll]');
  const compactChecklist = app.querySelector('[data-as-compact-checklist]');
  const content = app.querySelector('[data-as-content]');
  const side = app.querySelector('[data-as-side]');
  const layout = app.querySelector('[data-as-layout]');
  const title = app.querySelector('[data-as-title]');
  const stepLabel = app.querySelector('[data-as-step]');
  const back = app.querySelector('[data-as-action="back"]');
  const announce = app.querySelector('[data-as-announce]');
  const names = ['Demographics', 'Participants', 'Questions', 'Run Survey', 'Responses'];
  const groups = {
    gender: ['Man', 'My Gender Is Not Listed Here', 'Non-Binary or Gender Diverse', 'Prefer Not to Answer', 'Woman'],
    orientation: ['Asexual', 'Bisexual', 'Don’t Know', 'Gay', 'Heterosexual', 'Lesbian', 'My Sexual Orientation Is Not Listed Here', 'Pansexual', 'Prefer Not to Answer', 'Queer'],
    ethnicity: ['Arab', 'Asian or Asian British', 'Black or Black British', 'Mixed', 'Not Listed', 'Prefer Not to Answer', 'White'],
  };
  const kinds = ['Linear scale question', 'Long text question', 'Multiple options question'];
  const satisfaction = 'How satisfied are you with our AI product?';
  const toolsQuestion = 'Which other AI products are you currently using?';
  const sampleQuestions = [
    [kinds[0], satisfaction],
    [kinds[1], satisfaction],
    [kinds[2], toolsQuestion],
  ];
  const defaultOptions = ['ChatGPT', 'Midjourney', 'GrammarlyGO', 'Jasper', 'Synthesia'];
  const examplePrompt = 'AI product experience survey. Find out how satisfied people are with our AI product, what they would improve, and which other AI tools they use.';
  const makeQuestion = (kind = kinds[1], text = '') => ({
    kind, text, required: true, start: 1, end: 10, low: 'Not likely', high: 'Very likely',
    options: kind === kinds[2] && text === toolsQuestion ? [...defaultOptions] : ['', '', ''],
  });
  const makeScreener = () => ({ text: '', valid: ['', ''], invalid: ['', ''] });
  const freshFilters = () => ({ min: 0, max: 100, gender: 'all', orientation: 'all', ethnicity: 'all', source: 'all', person: 'all' });
  const freshState = () => ({
    step: 0, view: '', reviewed: [false, false, false], total: 30,
    min: 25, max: 75, gender: ['Man'], orientation: ['Asexual'], ethnicity: [],
    aiOn: true, voiceOn: true, autoRatio: true, ai: 10, voice: 20,
    prompt: examplePrompt, importUrl: '', studyTitle: '', language: 'English', screenerOn: true,
    screeners: [makeScreener()], questions: sampleQuestions.map(([kind, text]) => makeQuestion(kind, text)),
    filters: freshFilters(), sourceNote: '', runStart: 0, fraction: 0,
  });
  let state = freshState();
  let runTimer = 0;
  let activeDialog;

  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
  const checked = (yes) => yes ? ' checked' : '';
  const selected = (yes) => yes ? ' selected' : '';
  const optionMarkup = (items, value) => items.map((item) =>
    `<option${selected(item === value)}>${escape(item)}</option>`).join('');
  const field = (label, control) => `<label class="as-field"><span>${label}</span>${control}</label>`;
  const textInput = (path, value, hint = '', type = 'text', extra = '') =>
    `<input type="${type}" data-as-bind="${path}" value="${escape(value)}" placeholder="${escape(hint)}" ${extra}>`;
  const textArea = (path, value, hint = '', rows = 3) =>
    `<textarea data-as-bind="${path}" rows="${rows}" maxlength="1200" placeholder="${escape(hint)}">${escape(value)}</textarea>`;
  const select = (path, value, items) => `<select data-as-bind="${path}">${optionMarkup(items, value)}</select>`;
  const button = (label, action, { quiet = false, data = '', disabled = false } = {}) =>
    `<button class="as-button${quiet ? ' as-button--quiet' : ''}" type="button" data-as-action="${action}"${data}${disabled ? ' disabled' : ''}>${label}</button>`;
  const switchControl = (label, path, on, visible = false) =>
    `<label class="as-switch"><input type="checkbox" data-as-bind="${path}"${checked(on)} aria-label="${escape(label)}">${visible ? `<span>${label}</span>` : ''}</label>`;
  const block = (ordinal, heading, help, body = '', addition = '') => `
    <section class="as-section">
      <div class="as-section-heading">
        <span class="as-kicker">${ordinal}</span>
        <div class="as-inline"><h6>${heading}</h6>${addition}</div>
        ${help ? `<p class="as-help">${help}</p>` : ''}
      </div>
      ${body}
    </section>`;
  const numberOfResponses = (help) => `<div class="as-inline as-inline--count">
    ${block('setup.1', 'Number of Responses', help)}
    <label class="as-field as-count">${textInput('total', state.total, '', 'number', 'min="1" max="300" required')}<span>Responses</span></label>
  </div>`;

  function ageRange(minPath, maxPath, min, max, noLimits = false) {
    return `<div class="as-age">
      <div class="as-dual" style="--min:${min}%;--max:${max}%">
        <span class="as-dual-track" aria-hidden="true"><span></span></span>
        ${textInput(minPath, min, '', 'range', 'min="0" max="100" aria-label="Minimum age"')}
        ${textInput(maxPath, max, '', 'range', 'min="0" max="100" aria-label="Maximum age"')}
      </div>
      <div class="as-age-labels" style="--min:${min}%;--max:${max}%" aria-hidden="true">
        <output data-as-age-min>${noLimits && min === 0 ? 'no min' : `${min} Years Old`}</output>
        <output data-as-age-max>${noLimits && max === 100 ? 'no max' : `${max} Years Old`}</output>
      </div>
    </div>`;
  }

  function demographicOptions(key, name) {
    return `<div class="as-options${key === 'gender' ? ' as-options--gender' : ''}" role="group" aria-label="${name}">
      ${groups[key].map((option) => `<label class="as-option"><input type="checkbox" data-as-group="${key}" value="${escape(option)}"${checked(state[key].includes(option))}><span>${escape(option)}</span></label>`).join('')}
    </div>`;
  }

  function renderDemographics() {
    return numberOfResponses('Choose how many responses you want for this study.') +
      block('criteria.1', 'Age', 'Set the age range for your participants.', ageRange('min', 'max', state.min, state.max)) +
      block('criteria.2', 'Gender', 'Select any groups you want to include. Leave all boxes clear for no restriction.', demographicOptions('gender', 'Gender')) +
      block('criteria.3', 'Sexual orientation', 'Choose which identities you want represented.', demographicOptions('orientation', 'Sexual orientation')) +
      block('criteria.4', 'Ethnicity', 'Choose any ethnic groups you want to include.', demographicOptions('ethnicity', 'Ethnicity'));
  }

  function ratioText() {
    if (!state.aiOn && !state.voiceOn) return 'No response source selected';
    const ai = Math.round(state.ai / state.total * 100);
    return `About ${ai}% AI / ${100 - ai}% Voice®`;
  }

  function renderParticipants() {
    const locked = state.autoRatio || !state.aiOn || !state.voiceOn;
    const lock = locked ? ' disabled' : '';
    return numberOfResponses('This is the total number of responses across the selected sources.') +
      block('source.1', 'AI Responds', 'Include simulated responses from AI participants matching the study criteria.', '', switchControl('Include AI responses', 'aiOn', state.aiOn)) +
      block('source.2', 'Voice® Responds', 'Include responses from people who take part through Voice®.', '', switchControl('Include Voice responses', 'voiceOn', state.voiceOn)) +
      block('setup.2', 'AI / Voice® Responds Ratio', 'Choose how to split the response target between the two sources.', `
        <div class="as-card as-ratio">
          <div class="as-inline as-ratio-auto">${switchControl('Let AI decide the number of responses', 'autoRatio', state.autoRatio, true)}</div>
          ${textInput('ratio', Math.round(state.ai / state.total * 100), '', 'range', `min="0" max="100" aria-label="Percentage of AI responses"${lock}`)}
          <output data-as-ratio>${ratioText()}</output>
          <div class="as-fields">
            ${field('AI Responds', textInput('ai', state.ai, '', 'number', `min="0" max="${state.total}"${lock}`))}
            ${field('Voice® Responds', textInput('voice', state.voice, '', 'number', `min="0" max="${state.total}"${lock}`))}
          </div>
        </div>`);
  }

  function renderQuestionStart() {
    return `<div class="as-choice-column">
      <p class="as-question-prompt">Would you like to create a new survey using our AI tools, or continue with an existing one?</p>
      ${block('option.1', 'Create a new survey', 'Tell us what you want to learn. For example, “I want to understand how customers use AI products.”', `
        <form data-as-form="create">
          ${field('<span class="as-visually-hidden">Survey description</span>', textArea('prompt', state.prompt, 'Enter a description of your survey…', 5))}
          <div class="as-align-end">${button('Create', 'create')}</div>
        </form>`)}
      ${block('option.2', 'Continue with an existing survey', 'Paste a survey URL to walk through the import, or upload a text or CSV file of questions.', `
        <form data-as-form="import">
          ${field('<span class="as-visually-hidden">Survey URL</span>', textInput('importUrl', state.importUrl, 'Paste a survey URL here', 'url'))}
          <div class="as-align-end">${button('Import from URL', 'import')}</div>
        </form>
        <div class="as-align-end as-upload">
          <input type="file" data-as-file accept=".csv,.txt,text/csv,text/plain" hidden>
          ${button('Upload from Desktop', 'upload')}
        </div>`)}
    </div>`;
  }

  function answerLines(path, values, label) {
    return values.map((value, i) => `<div class="as-answer-line">
      ${textInput(`${path}.${i}`, value, label, 'text', `aria-label="${label} ${i + 1}"`)}
      ${values.length > 1 && i > 0 ? button('<img class="as-remove-icon" src="assets/survey/remove.svg" alt="">', 'remove-item', {
        quiet: true, data: ` data-path="${path}" data-index="${i}" aria-label="Remove ${label.toLowerCase()} ${i + 1}"`,
      }) : ''}
    </div>`).join('');
  }

  function listAction(label, path) {
    return `<div class="as-align-center">${button(label, 'add-item', { quiet: true, data: ` data-path="${path}"` })}</div>`;
  }

  function renderScreener(screener, i) {
    const path = `screeners.${i}`;
    return `<div class="as-card">
      <div class="as-inline"><b>Screener Question ${i + 1}</b>${i ? button('Remove', 'remove-item', { quiet: true, data: ` data-path="screeners" data-index="${i}"` }) : ''}</div>
      ${field('Screener Question', textArea(`${path}.text`, screener.text, 'Enter a question…'))}
      <div class="as-answer-group"><b>Valid Answers</b>
        ${answerLines(`${path}.valid`, screener.valid, 'Valid answer')}
        ${listAction('+ Add another valid answer', `${path}.valid`)}
      </div>
      <div class="as-answer-group"><b>Invalid Answers</b>
        ${answerLines(`${path}.invalid`, screener.invalid, 'Invalid answer')}
        ${listAction('+ Add another invalid answer', `${path}.invalid`)}
      </div>
    </div>`;
  }

  function renderQuestion(question, i) {
    const path = `questions.${i}`;
    let extras = '';
    if (question.kind === kinds[0]) {
      extras = `<div class="as-fields">
        ${field('Start value', textInput(`${path}.start`, question.start, '', 'number', 'min="0" max="9"'))}
        ${field('End value', textInput(`${path}.end`, question.end, '', 'number', 'min="1" max="10"'))}
        ${field('Start label', textInput(`${path}.low`, question.low))}
        ${field('End label', textInput(`${path}.high`, question.high))}
      </div>`;
    } else if (question.kind === kinds[2]) {
      extras = `<div class="as-answer-group"><b>Options</b>
        ${answerLines(`${path}.options`, question.options, 'Option')}
        ${listAction('+ Add another option', `${path}.options`)}
      </div>`;
    }
    return block(`question.${i + 1}`, `Survey Question ${i + 1}`, '', `
      <div class="as-card">
        <div class="as-inline">${field('Question type', select(`${path}.kind`, question.kind, kinds))}
          ${switchControl('Required', `${path}.required`, question.required, true)}</div>
        ${field('Question', textArea(`${path}.text`, question.text, 'Enter a question…'))}
        ${extras}
        ${state.questions.length > 1 ? `<div class="as-align-end">${button('Remove question', 'remove-item', { quiet: true, data: ` data-path="questions" data-index="${i}"` })}</div>` : ''}
      </div>`);
  }

  function renderQuestionEditor() {
    return block('component.1', 'Study details', 'Give the survey a title and choose the language participants will see.', `
      ${state.sourceNote ? `<p class="as-help" role="status">${escape(state.sourceNote)}</p>` : ''}
      <div class="as-fields">
        ${field('Survey title', textInput('studyTitle', state.studyTitle, 'Give your survey a title'))}
        ${field('Language', select('language', state.language, ['English', 'French', 'German', 'Italian', 'Spanish']))}
      </div>`) +
      block('screener.1', 'Screener', 'Use optional screening questions to check whether a participant is a match.', state.screenerOn ? `
        ${state.screeners.map(renderScreener).join('')}
        ${listAction('+ Add another screener question', 'screeners')}` : '',
      switchControl('Use screening questions', 'screenerOn', state.screenerOn)) +
      state.questions.map(renderQuestion).join('') +
      listAction('+ Add another survey question', 'questions');
  }

  function digits(value) {
    const str = String(value).padStart(3, '0');
    const firstDigit = str.search(/[1-9]/);
    return [...str].map((char, index) =>
      `<span class="as-digit${firstDigit < 0 || index < firstDigit ? ' as-digit--muted' : ''}">${char}</span>`).join('');
  }

  const digitRow = (data) => `<div class="as-digit-row" aria-hidden="true">${data}</div>`;
  const totalDigits = (count, total) => digits(count) + '<span class="as-digit-separator">/</span>' + digits(total);

  function renderRun() {
    return block('source.1', 'AI Responds', 'Watch the simulated AI responses arrive.', '<div data-as-count-ai></div>') +
      block('source.2', 'Voice® Responds', 'Follow progress for the sample responses from people.', `
        <div data-as-count-voice></div>
        <div class="as-run-copy">${button('Copy Survey URL', 'copy-url')}</div>`) +
      block('stats.1', 'Estimated completion time<br>for AI Responds', 'This prototype plays the waiting period in a few seconds.', '<div data-as-time></div>') +
      block('stats.2', 'Voice® Responds completion rate', 'The percentage of the Voice® response target that has arrived.', '<div data-as-rate></div>');
  }

  const nextHelp = [
    'Choose who will answer your questions.',
    'Create a survey or start with an existing one.',
    'See how the survey collects responses from each source.',
    'Compare AI and Voice® responses as they come in.',
  ];

  const displayText = (values, empty) => values.length ? values.map(escape).join(', ') : empty;
  const currentQuestions = () => state.questions.filter(({ text }) => text.trim());

  function renderChecklist() {
    const show = state.step > 0 || state.reviewed[0];
    if (!show) return '';
    const lengths = kinds.map((kind) => currentQuestions().filter((question) => question.kind === kind).length);
    return `<div class="as-checklist">
      <span class="as-kicker">Checklist</span>
      <div><h6>Demographics</h6>
        <p>Participants aged <b>${state.min} to ${state.max}</b>.
        Gender: <b>${displayText(state.gender, 'any')}</b>.
        Sexual orientation: <b>${displayText(state.orientation, 'any')}</b>.
        Ethnicity: <b>${displayText(state.ethnicity, 'any')}</b>.</p></div>
      ${state.step > 1 ? `<div><h6>Participants</h6><p>The study is set to collect <b>${state.voice} Voice® responses</b> and <b>${state.ai} AI responses</b>.</p></div>` : ''}
      ${state.step > 2 ? `<div><h6>Questions</h6><p><b>${escape(state.studyTitle)}</b> includes ${currentQuestions().length} questions in ${escape(state.language)}.</p>
        <ul>${lengths.map((count, i) => count ? `<li>${count} ${kinds[i].replace(' question', '').toLowerCase()}</li>` : '').join('')}</ul></div>` : ''}
    </div>`;
  }

  function jumpIcon(arrow) {
    if (arrow === '→' || arrow === '↓') {
      const direction = arrow === '↓' ? ' class="as-arrow-down"' : '';
      return `<img${direction} src="assets/survey/next.svg" alt="">`;
    }
    return `<svg width="120" height="96" viewBox="0 0 120 96" fill="none" stroke="currentColor" stroke-width="8">
      <path d="M36 48h48${arrow === '+' ? 'M60 24v48' : ''}"/>
    </svg>`;
  }

  function jump(action, arrow, kicker, heading, help, options = {}) {
    const { muted = false, disabled = false, label = heading } = options;
    return `<button class="as-jump${muted ? ' as-jump--muted' : ''}" type="button" data-as-action="${action}" aria-label="${escape(label)}"${disabled ? ' disabled' : ''}>
      <span class="as-arrow" aria-hidden="true">${jumpIcon(arrow)}</span>
      <span class="as-kicker">${kicker}</span>
      <span class="as-jump-title">${heading}</span>
      ${help ? `<span class="as-help">${help}</span>` : ''}
    </button>`;
  }

  function renderSide() {
    const running = state.step === 3 && state.fraction < 1;
    const startingQuestions = state.step === 2 && state.view !== 'editor';
    const reviewing = state.step < 3 && !state.reviewed[state.step];
    side.classList.toggle('as-side--results', state.step === 4);
    const checklist = state.step === 4 ? '' : renderChecklist();
    compactChecklist.innerHTML = checklist;
    if (state.step === 4) {
      const filtered = state.view === 'filtered';
      const summary = state.view === 'summary';
      const actions =
        (summary ? '' : jump('summary', '→', 'next step.', 'Summary', 'Read the findings alongside each set of responses.')) +
        (summary ? '' : jump('toggle-filter', filtered ? '−' : '+', 'screening tool.', filtered ? 'Remove Filter' : 'Apply Filter',
          filtered ? 'Return to all responses.' : 'Focus on a particular group or source.')) +
        jump('download', '↓', 'next step.', filtered ? 'Download Selective Responses' : 'Download Responses', 'Save the sample answers as a CSV.');
      side.innerHTML = `<div class="as-side-actions">${actions}</div>`;
    } else {
      side.innerHTML = checklist +
        jump('next', '→', reviewing && !startingQuestions ? 'review selections' : 'next step.', names[state.step + 1], nextHelp[state.step], {
          muted: reviewing || startingQuestions || running,
          disabled: startingQuestions || running,
          label: reviewing && !startingQuestions ? `Review ${names[state.step].toLowerCase()}` : `Continue to ${names[state.step + 1]}`,
        });
    }
  }

  function filterChoices(key, label, items) {
    return `<div class="as-filter-choices" role="group" aria-label="${label}">
      ${items.map(([value, description]) => `<button class="as-filter-chip" type="button" data-as-action="filter-choice"
        data-key="${key}" data-value="${escape(value)}" aria-pressed="${state.filters[key] === value}">${escape(description)}</button>`).join('')}
    </div>`;
  }

  function filterFields() {
    return `<div class="as-filter-fields">
      <div class="as-filter-row"><span class="as-kicker">filter.1</span>
        <span class="as-filter-chip">Age</span>
        ${ageRange('filters.min', 'filters.max', state.filters.min, state.filters.max, true)}
        ${filterChoices('gender', 'Gender', [['all', 'All Gender'], ...groups.gender.map((name) => [name, name])])}
        ${filterChoices('orientation', 'Sexual orientation', [['all', 'All Sexual orientation'], ...groups.orientation.map((name) => [name, name])])}
        ${filterChoices('ethnicity', 'Ethnicity', [['all', 'All Ethnicity'], ...groups.ethnicity.map((name) => [name, name])])}
      </div>
      <div class="as-filter-row"><span class="as-kicker">filter.2</span>
        ${filterChoices('source', 'Response source', [['all', 'All Responds'], ['ai', 'Only AI Responds'], ['voice', 'Only Voice® Responds']])}
      </div>
      <div class="as-filter-row"><span class="as-kicker">filter.3</span>
        ${filterChoices('person', 'Respondent', [['all', 'All'], ...window.getSurveyResponseRows({}).map((row) => [
          String(row.id), `${row.source === 'ai' ? 'AI' : 'Voice®'} Responds #${row.id}`,
        ])])}
      </div>
    </div>`;
  }

  function renderResults() {
    const filtered = state.view === 'filtered';
    content.innerHTML = (filtered ? `
      <section class="as-filters" aria-label="Response filters">
        <span class="as-kicker">status.1</span>
        <h6 data-as-filter-status aria-live="polite" aria-atomic="true"></h6>
        ${filterFields()}
      </section>` : '') + '<div data-as-results></div>';
    updateResults();
  }

  function updateResults() {
    const results = content.querySelector('[data-as-results]');
    if (!results) return;
    const defaults = freshFilters();
    const status = content.querySelector('[data-as-filter-status]');
    if (status) {
      const { min, max, ...choices } = state.filters;
      const ageSelected = min !== defaults.min || max !== defaults.max;
      const count = Number(ageSelected) + Object.values(choices).filter((value) => value !== 'all').length;
      const label = `${count} ${count === 1 ? 'filter' : 'filters'} selected`;
      if (status.textContent !== label) status.textContent = label;
    }
    window.renderSurveyResults(results, state.view || 'responses', state.view === 'filtered' ? state.filters : defaults);
  }

  function render(focusHeading = false) {
    const resultTitles = { filtered: 'Filtered Responses', summary: 'Summary' };
    stepLabel.textContent = `Step.${state.step + 1}`;
    title.textContent = state.step === 4 ? resultTitles[state.view] || 'Responses' : names[state.step];
    back.hidden = state.step === 0;
    layout.classList.toggle('as-layout--results', state.step === 4);
    layout.classList.toggle('as-layout--filtered', state.view === 'filtered');
    layout.classList.toggle('as-layout--summary', state.view === 'summary');
    if (state.step === 4) {
      renderResults();
    } else {
      const renderers = [renderDemographics, renderParticipants, state.view === 'editor' ? renderQuestionEditor : renderQuestionStart, renderRun];
      content.innerHTML = renderers[state.step]();
    }
    renderSide();
    if (state.step === 3) showProgress();
    if (focusHeading) {
      scrollPane.scrollTop = 0;
      title.focus({ preventScroll: true });
      const heading = title.getBoundingClientRect();
      const headerInset = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0;
      if (heading.top < headerInset || heading.bottom > window.innerHeight) app.scrollIntoView({ block: 'start' });
    }
  }

  function availableTotal(value) {
    return Math.max(1, Math.min(300, Math.round(value)));
  }

  function setSplit(preferred = state.ai) {
    if (!state.aiOn && !state.voiceOn) {
      state.ai = state.voice = 0;
      return;
    }
    state.ai = !state.aiOn ? 0 : !state.voiceOn ? state.total :
      Math.max(0, Math.min(state.total, state.autoRatio ? Math.round(state.total / 3) : Math.round(preferred)));
    state.voice = state.total - state.ai;
  }

  function showProgress() {
    const aiCount = state.fraction === 1 ? state.ai : Math.floor(state.ai * Math.min(1, state.fraction * 1.27));
    const voiceCount = state.fraction === 1 ? state.voice : Math.floor(state.voice * state.fraction);
    const minutes = aiCount === state.ai ? 0 : Math.ceil(10 * (1 - state.fraction));
    const rate = state.voice ? Math.round(voiceCount / state.voice * 100) : 0;
    const slots = [
      ['[data-as-count-ai]', digitRow(totalDigits(aiCount, state.ai)), `${aiCount} of ${state.ai} AI responses`],
      ['[data-as-count-voice]', digitRow(totalDigits(voiceCount, state.voice)), `${voiceCount} of ${state.voice} Voice responses`],
      ['[data-as-time]', digitRow(digits(0) + '<span class="as-digit-separator">hours</span>' + digits(minutes) + '<span class="as-digit-separator">minutes</span>'), `${minutes} simulated minutes remaining`],
      ['[data-as-rate]', digitRow(digits(rate) + '<span class="as-digit-separator">.</span>' + '<span class="as-digit">0</span><span class="as-digit-separator">%</span>'), `${rate}% of Voice responses complete`],
    ];
    for (const [selector, markup, label] of slots) {
      const element = content.querySelector(selector);
      if (element && element.dataset.description !== label) {
        element.innerHTML = markup + `<span class="as-visually-hidden">${label}</span>`;
        element.dataset.description = label;
      }
    }
  }

  function beginRun() {
    clearInterval(runTimer);
    state.runStart = Date.now();
    state.fraction = 0;
    state.step = 3;
    state.view = '';
    render(true);
    announce.textContent = 'Survey simulation is running.';
    runTimer = window.setInterval(() => {
      state.fraction = Math.min(1, (Date.now() - state.runStart) / 9000);
      if (state.step === 3) showProgress();
      if (state.fraction < 1) return;
      clearInterval(runTimer);
      if (state.step === 3) {
        renderSide();
        announce.textContent = 'Survey simulation complete. Responses are ready to view.';
      }
    }, 350);
  }

  function reviewNext(control) {
    const step = state.step;
    const totalField = content.querySelector('[data-as-bind="total"]');
    if (step <= 1 && totalField && !totalField.reportValidity()) return;
    if (step === 1 && !state.aiOn && !state.voiceOn) {
      announce.textContent = 'Select at least one response source.';
      content.querySelector('[data-as-bind="aiOn"]').focus();
      return;
    }
    if (step === 2 && state.view === 'editor') {
      const missing = !state.studyTitle.trim() ? 'studyTitle' : !currentQuestions().length ? 'questions.0.text' : '';
      if (missing) {
        const input = content.querySelector(`[data-as-bind="${missing}"]`);
        input.required = true;
        input.reportValidity();
        input.focus();
        return;
      }
    }
    if (!state.reviewed[step] && step < 3) {
      state.reviewed[step] = true;
      renderSide();
      if (compactChecklist.getClientRects().length) scrollPane.scrollTop = 0;
      side.querySelector('[data-as-action="next"]').focus({ preventScroll: true });
      announce.textContent = `${names[step]} reviewed. Continue to ${names[step + 1]}.`;
      return;
    }
    if (control.disabled) return;
    if (step === 2) {
      beginRun();
      return;
    }
    state.step += 1;
    state.view = '';
    render(true);
  }

  function goBack() {
    if (state.step === 4 && state.view) {
      state.view = '';
    } else if (state.step === 2 && state.view === 'editor') {
      state.view = '';
    } else {
      state.step -= 1;
      state.view = state.step === 2 ? 'editor' : '';
    }
    render(true);
  }

  function openQuestionEditor(note) {
    if (!state.studyTitle.trim()) {
      state.studyTitle = state.prompt.trim().split(/[.!?\n]/)[0].slice(0, 84) || 'AI product experience survey';
    }
    state.sourceNote = note;
    state.view = 'editor';
    state.reviewed[2] = false;
    render(true);
  }

  function useExampleQuestions(note) {
    state.questions = sampleQuestions.map(([kind, text]) => makeQuestion(kind, text));
    state.studyTitle = '';
    openQuestionEditor(note);
  }

  function createExample() {
    useExampleQuestions('This demo starts with three editable example questions.');
  }

  function importExample() {
    const urlField = content.querySelector('[data-as-bind="importUrl"]');
    urlField.required = true;
    if (!urlField.reportValidity()) return;
    if (!/^https?:\/\//i.test(urlField.value.trim())) {
      urlField.setCustomValidity('Enter a survey address beginning with https:// or http://.');
      urlField.reportValidity();
      return;
    }
    useExampleQuestions('This demo shows the URL import flow using editable example questions.');
  }

  async function importFile(file) {
    if (!file) return;
    const status = document.createElement('p');
    status.className = 'as-help';
    status.setAttribute('role', 'status');
    const upload = content.querySelector('.as-upload');
    upload.after(status);
    if (file.size > 250000 || !/\.(csv|txt)$/i.test(file.name)) {
      status.textContent = 'Choose a text or CSV file smaller than 250 KB.';
      return;
    }
    try {
      const text = await file.text();
      if (!upload.isConnected) return;
      const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
      const questions = lines
        .map((line) => /\.csv$/i.test(file.name) ? line.match(/^(?:"((?:[^"]|"")*)"|([^,]*))/)?.slice(1).find((part) => part !== undefined)?.replaceAll('""', '"') : line)
        .filter((line) => line && !/^questions?$/i.test(line))
        .slice(0, 12).map((line) => makeQuestion(kinds[1], line.slice(0, 1200)));
      if (!questions.length) {
        status.textContent = 'No questions were found. Put one question on each line or in the first CSV column.';
        return;
      }
      state.questions = questions;
      state.studyTitle = file.name.replace(/\.[^.]+$/, '');
      openQuestionEditor(`${questions.length} questions added from ${file.name}.`);
    } catch {
      status.textContent = 'This file could not be read.';
    }
  }

  function openDialog(heading, markup, opener = document.activeElement) {
    if (activeDialog?.open) return null;
    const overlay = document.createElement('div');
    overlay.className = 'as-dialog-overlay';
    const dialog = document.createElement('dialog');
    dialog.className = 'as-dialog';
    dialog.setAttribute('aria-labelledby', 'as-dialog-title');
    dialog.innerHTML = `<header class="as-dialog-header">
      <h6 id="as-dialog-title">${heading}</h6>
      ${button('Close', 'close-dialog', { quiet: true, data: ' autofocus' })}
    </header><div class="as-dialog-content">${markup}</div>`;
    overlay.append(dialog);
    app.append(overlay);
    activeDialog = dialog;
    screen.inert = true;
    dialog.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      dialog.close();
    });
    dialog.addEventListener('close', () => {
      overlay.remove();
      if (activeDialog !== dialog) return;
      activeDialog = null;
      screen.inert = false;
      if (app.contains(opener)) opener.focus({ preventScroll: true });
    }, { once: true });
    dialog.show();
    return dialog;
  }

  function openSampleSurvey() {
    const scale = Array.from({ length: 10 }, (_, i) => String(i + 1));
    openDialog('AI product experience survey', `
      <p class="as-help">Sample survey. Answers stay in this preview.</p>
      <form data-as-form="respond" class="as-card">
        ${field(satisfaction, `<select required><option value="">Choose 1 to 10</option>${optionMarkup(scale, '')}</select>`)}
        ${field('What worked well, and what could improve?', '<textarea rows="3" maxlength="1200"></textarea>')}
        <fieldset><legend>${toolsQuestion}</legend><div class="as-options">${defaultOptions.map((name) =>
          `<label class="as-option"><input type="checkbox"><span>${escape(name)}</span></label>`).join('')}</div></fieldset>
        <div class="as-align-end"><button type="submit" class="as-button">Submit sample response</button></div>
      </form>`);
  }

  async function copySurveyUrl(opener) {
    const url = new URL(window.location.href);
    url.searchParams.set('survey', 'preview');
    url.hash = 'ai-survey';
    try {
      await navigator.clipboard.writeText(url.href);
      announce.textContent = 'Sample survey URL copied.';
      content.querySelector('[data-as-action="copy-url"]')?.replaceChildren('Survey URL copied');
    } catch {
      const dialog = openDialog('Copy sample survey URL', field('Survey URL', `<input value="${escape(url.href)}" type="text" readonly>`), opener);
      dialog?.querySelector('input').select();
    }
  }

  function downloadResponses() {
    const filtered = state.view === 'filtered';
    const rows = window.getSurveyResponseRows(filtered ? state.filters : freshFilters());
    const fields = ['id', 'age', 'gender', 'orientation', 'ethnicity', 'source', 'response'];
    const cell = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
    const csv = fields.join(',') + '\r\n' + rows.map((row) => fields.map((key) => cell(row[key])).join(',')).join('\r\n');
    const href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = href;
    link.download = filtered ? 'ai-survey-selected-sample.csv' : 'ai-survey-sample.csv';
    app.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(href), 1000);
    announce.textContent = `Downloaded ${rows.length} sample responses.`;
  }

  function changeResultView(view, focus = true) {
    state.view = view;
    render(focus);
  }

  function setFilter(key, value) {
    state.filters[key] = value;
    for (const control of app.querySelectorAll(`[data-as-action="filter-choice"][data-key="${key}"]`)) {
      control.setAttribute('aria-pressed', String(control.dataset.value === value));
    }
    updateResults();
  }

  function dataOwner(path) {
    const words = path.split('.');
    const name = words.pop();
    return [words.reduce((root, word) => root[word], state), name];
  }

  function editList(control) {
    const path = control.dataset.path;
    const [owner, fieldName] = dataOwner(path);
    const list = owner[fieldName];
    const add = control.dataset.asAction === 'add-item';
    if (add) {
      list.push(path === 'screeners' ? makeScreener() : path === 'questions' ? makeQuestion() : '');
    } else {
      list.splice(Number(control.dataset.index), 1);
    }
    render();
    let selector = `[data-as-action="add-item"][data-path="${path}"]`;
    if (add) {
      const suffix = path === 'screeners' || path === 'questions' ? '.text' : '';
      selector = `[data-as-bind="${path}.${list.length - 1}${suffix}"]`;
    }
    content.querySelector(selector)?.focus();
  }

  function updateAgeInputs(control, owner, filter) {
    const name = control.dataset.asBind.split('.').at(-1);
    owner[name] = name === 'min' ? Math.min(Number(control.value), owner.max) : Math.max(Number(control.value), owner.min);
    const prefix = filter ? 'filters.' : '';
    for (const container of app.querySelectorAll('.as-age')) {
      if (!container.querySelector(`[data-as-bind="${prefix}min"]`)) continue;
      for (const track of container.querySelectorAll('.as-dual, .as-age-labels')) {
        track.style.setProperty('--min', `${owner.min}%`);
        track.style.setProperty('--max', `${owner.max}%`);
      }
      for (const marker of ['min', 'max']) {
        const number = owner[marker];
        container.querySelector(`[data-as-bind="${prefix}${marker}"]`).value = number;
        container.querySelector(`[data-as-age-${marker}]`).textContent =
          filter && number === (marker === 'min' ? 0 : 100) ? `no ${marker}` : `${number} Years Old`;
      }
    }
    if (filter) updateResults();
    else if (state.reviewed[0]) {
      renderSide();
    }
  }

  function syncParticipantFields(origin) {
    for (const key of ['ai', 'voice', 'ratio']) {
      const field = content.querySelector(`[data-as-bind="${key}"]`);
      if (field && field !== origin) field.value = key === 'ratio' ? Math.round(state.ai / state.total * 100) : state[key];
      if (field && key !== 'ratio') field.max = state.total;
    }
    const ratio = content.querySelector('[data-as-ratio]');
    if (ratio) ratio.textContent = ratioText();
  }

  app.addEventListener('input', (event) => {
    const input = event.target;
    if (input.dataset.asGroup) {
      const list = state[input.dataset.asGroup];
      state[input.dataset.asGroup] = input.checked ? [...list, input.value] : list.filter((value) => value !== input.value);
      if (state.reviewed[0]) renderSide();
      return;
    }
    const path = input.dataset.asBind;
    if (!path) return;
    const [owner, name] = dataOwner(path);
    if (name === 'min' || name === 'max') {
      updateAgeInputs(input, owner, owner === state.filters);
      return;
    }
    if (name === 'importUrl') input.setCustomValidity('');
    if (['aiOn', 'voiceOn', 'autoRatio', 'screenerOn', 'kind'].includes(name)) {
      owner[name] = input.type === 'checkbox' ? input.checked : input.value;
      setSplit();
      render();
      content.querySelector(`[data-as-bind="${path}"]`)?.focus({ preventScroll: true });
      return;
    }
    if (name === 'total') {
      if (!input.validity.valid) return;
      state.total = availableTotal(Number(input.value));
      setSplit();
      syncParticipantFields(input);
      return;
    }
    if (['ai', 'voice', 'ratio'].includes(name)) {
      if (!input.validity.valid || input.value === '') return;
      const value = Number(input.value);
      setSplit(name === 'voice' ? state.total - value : name === 'ratio' ? value / 100 * state.total : value);
      syncParticipantFields(input);
      return;
    }
    owner[name] = input.type === 'checkbox' ? input.checked :
      input.type === 'number' && input.value !== '' ? Number(input.value) : input.value;
  });

  app.addEventListener('change', (event) => {
    const input = event.target;
    if (input.matches('[data-as-file]')) {
      importFile(input.files[0]);
      input.value = '';
    } else if (['ai', 'voice'].includes(input.dataset.asBind)) {
      syncParticipantFields();
    }
  });

  app.addEventListener('submit', (event) => {
    const form = event.target.dataset.asForm;
    if (!form) return;
    event.preventDefault();
    if (form === 'create') createExample();
    if (form === 'import') importExample();
    if (form === 'respond') {
      event.target.innerHTML = '<p role="status">Thanks for trying the sample survey.</p>';
    }
  });

  const actions = {
    back: goBack,
    next: reviewNext,
    create: createExample,
    import: importExample,
    upload: () => content.querySelector('[data-as-file]').click(),
    'add-item': editList,
    'remove-item': editList,
    'copy-url': copySurveyUrl,
    summary: () => changeResultView('summary'),
    'toggle-filter': () => {
      const enabled = state.view !== 'filtered';
      if (!enabled) state.filters = freshFilters();
      changeResultView(enabled ? 'filtered' : '');
    },
    'filter-choice': (control) => setFilter(control.dataset.key, control.dataset.value),
    'close-dialog': (control) => control.closest('dialog').close(),
    download: downloadResponses,
    reset: () => {
      activeDialog?.close();
      clearInterval(runTimer);
      state = freshState();
      render(true);
      announce.textContent = 'Survey demo restarted.';
    },
  };

  study.addEventListener('click', (event) => {
    const control = event.target.closest('[data-as-action]');
    if (control && !control.disabled) actions[control.dataset.asAction]?.(control);
  });

  render();
  app.hidden = false;
  footer.hidden = false;
  if (new URLSearchParams(window.location.search).get('survey') === 'preview') openSampleSurvey();
})();
