(() => {
  const assetPath = 'assets/survey/';
  const responseRows = [
    {
      id: 12, age: 26, gender: 'Man', orientation: 'Asexual', ethnicity: 'Asian or Asian British', source: 'voice',
      response: 'The AI tools have significantly streamlined our workflow. I was able to generate a well-structured survey in minutes — really impressive.'
    },
    {
      id: 13, age: 31, gender: 'Woman', orientation: 'Bisexual', ethnicity: 'Mixed', source: 'voice',
      response: 'They’re promising and quite intuitive, but I’d like a bit more control over the output, especially when fine-tuning tone and wording.'
    },
    {
      id: 14, age: 35, gender: 'Non-Binary or Gender Diverse', orientation: 'Queer', ethnicity: 'White', source: 'ai',
      response: 'Very easy to use, even for someone without a research background. The suggestions felt relevant and saved me a lot of time.'
    },
    {
      id: 15, age: 57, gender: 'Woman', orientation: 'Heterosexual', ethnicity: 'Black or Black British', source: 'voice',
      response: 'Overall helpful, but some of the questions generated felt too generic. I’d love to see more customization options for niche topics.'
    },
    {
      id: 16, age: 41, gender: 'Man', orientation: 'Gay', ethnicity: 'Arab', source: 'ai',
      response: 'It’s okay — sometimes the AI gets it right, other times I end up rewriting the suggestions. Still, it’s a good starting point.'
    }
  ];

  const question = 'How satisfied are you with our AI product?';
  const questions = [
    {
      type: 'Linear scale question',
      title: question,
      summary: 'Older Users Report Higher Satisfaction with AI Product',
      explanation: 'Satisfaction levels trend upward with age. Both Voice® and AI-generated responses show a steady increase, with older users (especially those over 60) reporting higher satisfaction. On average, responses hover around the 6–8 range, indicating general contentment. AI-generated responses tend to score slightly lower than human responses across all age brackets, suggesting subtle nuance differences in satisfaction detection.'
    },
    {
      type: 'Long text question',
      title: question,
      summary: 'Users Find AI Tools Helpful, but Want More Control',
      explanation: 'Users generally view the AI tools positively, highlighting their ease of use, time-saving capabilities, and intuitive interface. Several respondents appreciated how quickly they could generate structured outputs, even without a research background. However, some expressed a desire for greater customization and control, particularly when dealing with niche topics or refining tone. While the tools are seen as a helpful starting point, a few noted that AI-generated suggestions occasionally feel generic and may require manual editing.'
    },
    {
      type: 'Multiple options question',
      title: 'Which other AI products are you currently using?',
      summary: 'ChatGPT Leads AI Tool Usage Among Respondents',
      explanation: 'Respondents use a wide range of AI tools, with ChatGPT being the most commonly used, followed by Midjourney and GrammarlyGO. Jasper and Synthesia are used less frequently, suggesting a concentration around general-purpose language and creative tools. The data reflects that users of your product are already familiar with mainstream AI solutions, indicating a relatively tech-savvy audience.'
    }
  ];

  const tools = ['ChatGPT', 'Midjourney', 'GrammarlyGO', 'Jasper', 'Synthesia'];
  const ages = [25, 35, 45, 55, 65, 75];
  const axisValues = [10, 8, 6, 4, 2, 0];
  const noFilter = (value) => !value || /^all(?:\s|$)/i.test(value);
  const normalize = (value) => String(value ?? '').trim().toLowerCase();

  function getResponseRows({ min, max, gender, orientation, ethnicity, source, person } = {}) {
    const matches = (value, filter) => noFilter(filter) || normalize(value) === normalize(filter);
    return responseRows.filter((row) => (
      (min == null || min === '' || row.age >= min) &&
      (max == null || max === '' || row.age <= max) &&
      matches(row.gender, gender) &&
      matches(row.orientation, orientation) &&
      matches(row.ethnicity, ethnicity) &&
      matches(row.source, source) &&
      matches(row.id, person)
    ));
  }

  function lineChart(filters = {}) {
    const showVoice = filters.source !== 'ai';
    const showAi = filters.source !== 'voice';
    const agePosition = (age) => Math.max(0, Math.min(100, (age - 25) * 2));
    const left = agePosition(filters.min ?? 25);
    const right = 100 - agePosition(filters.max ?? 75);
    const sources = showVoice && showAi ? 'both sources' : showVoice ? 'Voice®' : 'AI';

    return `
      <figure class="as-result-chart" aria-label="Survey example. Satisfaction rises with age for ${sources}.">
        <figcaption class="as-result-legend">
          ${showVoice ? `<span><img src="${assetPath}chart-dot-voice.svg" alt="">Voice® Responds</span>` : ''}
          ${showAi ? `<span><img src="${assetPath}chart-dot-ai.svg" alt="">AI Responds</span>` : ''}
        </figcaption>
        <div class="as-result-chart-area" aria-hidden="true">
          <span class="as-result-y-title">Linear scale</span>
          <div class="as-result-plot">
            ${axisValues.map((value, index) => `
              <div class="as-result-axis-line" style="--as-result-y: ${index * 20}%">
                <span>${value}</span><img src="${assetPath}chart-divider.svg" alt="">
              </div>
            `).join('')}
            <div class="as-result-series" style="--as-result-left: ${left}%; --as-result-right: ${right}%">
              ${showVoice ? `
                <img class="as-result-voice-fill" src="${assetPath}chart-fill.svg" alt="">
                <img class="as-result-voice" src="${assetPath}chart-voice.svg" alt="">
              ` : ''}
              ${showAi ? `<img class="as-result-ai" src="${assetPath}chart-ai.svg" alt="">` : ''}
            </div>
          </div>
          <div class="as-result-x-values">${ages.map((age) => `<span>${age}</span>`).join('')}</div>
          <span class="as-result-x-title">age</span>
        </div>
      </figure>
    `;
  }

  function responseList(rows) {
    const categories = [['age', 'Age'], ['gender', 'Gender'], ['ethnicity', 'Ethnicity']];
    return `
      <div class="as-result-respondents">
        <div class="as-result-categories" role="group" aria-label="Participant information">
          ${categories.map(([key, name]) => `
            <button type="button" data-as-result-category="${key}" aria-pressed="${key === 'age'}">${name}</button>
          `).join('')}
        </div>
        ${rows.length ? `
          <ul class="as-result-quotes">
            ${rows.map((row) => `
              <li>
                <img class="as-result-avatar" src="${assetPath}avatar-${row.id - 11}.png" alt="">
                <div class="as-result-quote">
                  <div class="as-result-person">
                    <span>Responds #${row.id}</span>
                    <span class="as-result-demographic" data-as-result-id="${row.id}">Age ${row.age}</span>
                  </div>
                  <blockquote>${row.response}</blockquote>
                </div>
              </li>
            `).join('')}
          </ul>
        ` : '<p class="as-result-empty">No example responses match these filters.</p>'}
      </div>
    `;
  }

  function toolUsage() {
    return `
      <div class="as-result-usage">
        <figure class="as-result-pie" aria-label="Example tool usage, led by ChatGPT, followed by Midjourney and GrammarlyGO.">
          <img src="${assetPath}pie.svg" alt="">
          <figcaption>
            ${tools.map((name, index) => `
              <span><img src="${assetPath}pie-dot-${index + 1}.svg" alt="">${name}</span>
            `).join('')}
          </figcaption>
        </figure>
        <ul class="as-result-tools" aria-label="AI products used by respondents">
          ${tools.map((name, index) => `
            <li><img src="${assetPath}tool-${index + 1}.png" alt=""><span>${name}</span></li>
          `).join('')}
        </ul>
      </div>
    `;
  }

  function renderResults(container, view, filters) {
    const rows = getResponseRows(view === 'filtered' ? filters : undefined);
    const content = [lineChart(view === 'filtered' ? filters : undefined), responseList(rows), toolUsage()];
    container.innerHTML = `
      <div class="as-results as-results--${view}">
        ${questions.map((item, index) => `
          <section class="as-result-question">
            <header>
              <div>question.${index + 1}</div>
              <div>${item.type}</div>
              <h6>${item.title}</h6>
            </header>
            <div class="as-result-comparison">
              ${content[index]}
              ${(view === 'summary' || (view === 'responses' && index === 1)) ? `
                <div class="as-result-explanation">
                  <div>${view === 'summary' ? `summary.${index + 1}` : 'AI summary.'}</div>
                  <h6>${item.summary}</h6>
                  <p>${item.explanation}</p>
                </div>
              ` : ''}
            </div>
          </section>
        `).join('')}
      </div>
    `;

    const categoryButtons = [...container.querySelectorAll('[data-as-result-category]')];
    const metadata = [...container.querySelectorAll('[data-as-result-id]')];
    const byId = new Map(rows.map((row) => [String(row.id), row]));
    for (const button of categoryButtons) {
      button.addEventListener('click', () => {
        const category = button.dataset.asResultCategory;
        for (const item of categoryButtons) {
          item.setAttribute('aria-pressed', String(item === button));
        }
        for (const label of metadata) {
          const row = byId.get(label.dataset.asResultId);
          label.textContent = category === 'age' ? `Age ${row.age}` : row[category];
        }
      });
    }

    return rows;
  }

  window.renderSurveyResults = renderResults;
  window.getSurveyResponseRows = getResponseRows;
})();
