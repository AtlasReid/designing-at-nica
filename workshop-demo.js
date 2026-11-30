(() => {
  const demo = document.querySelector("[data-workshop-demo]");
  if (!demo) return;

  const find = (name, scope = demo) => scope.querySelector(`[data-aw-${name}]`);
  const preview = find("preview");
  const frame = find("frame");
  const mobileNote = find("mobile-note");
  const themeButton = find("theme-toggle");
  const tools = find("tools");
  const toolsToggle = find("tools-toggle", tools);
  const platformViews = find("platform-views", tools);
  const runButton = find("run");
  const runOverlay = find("run-overlay");
  const runDialog = find("run-dialog");
  const runChecklist = find("run-checklist");
  const runStatus = find("run-status");
  const progress = find("progress");
  const status = find("status");
  const phase = find("phase");
  const completed = find("completed");
  const estimate = find("estimate");
  const taskList = find("task-list");
  const addActivity = find("add-activity");
  const activityLimit = find("activity-limit");
  const maxActivities = 6;
  const tabs = [...demo.querySelectorAll('[role="tab"][data-aw-tab]')];
  const panels = [...demo.querySelectorAll("[data-aw-panel]")];
  const content = (name) => find("content", panels.find((panel) => panel.dataset.awPanel === name));

  const tones = ["violet", "green", "amber", "pink", "sky"];
  const formats = ["Discussion notes", "Ranked list", "Concept summary", "Research questions"];
  const activities = [
    {
      title: "Map a food routine",
      goal: "Find the decisions people already make about food and drink in an ordinary week.",
      format: "Discussion notes",
      questions: ["What do you usually buy when time is tight?", "What do you tend to make again?"],
      followup: "Ask for an example from the past week."
    },
    {
      title: "Sort product ideas",
      goal: "Explore which ideas fit into routines people already have.",
      format: "Ranked list",
      questions: ["Which idea would you be curious to try first?", "What would make you leave it on the shelf?"],
      followup: "Ask what they would compare it with."
    },
    {
      title: "Compare the wording",
      goal: "Check what the product descriptions lead people to expect.",
      format: "Discussion notes",
      questions: ["What would you expect to find inside?", "How would you describe it in your own words?"],
      followup: "Ask which words they would change."
    },
    {
      title: "Build a concept",
      goal: "Sketch one product people could picture using.",
      format: "Concept summary",
      questions: ["What would make it easier to try?", "Where would you look for it?"],
      followup: "Ask how they would use it after the first purchase."
    },
    {
      title: "Plan a follow-up",
      goal: "Make a shortlist of questions to explore with people in a real workshop.",
      format: "Research questions",
      questions: ["Which idea are we making the most assumptions about?", "What could we show people to get a clearer answer?"],
      followup: "Keep the questions open and ask about actual behaviour."
    }
  ];
  const replayActivityCount = activities.length;

  const virtualPeople = [
    {
      name: "Mara Ellis", perspective: "Cooks for one",
      routine: "I keep eggs and a few vegetables on hand. I can make one portion without opening a big pack.",
      response: "I could try a meal pack, but I usually skip the ones meant for two. I don’t want to buy much more than I’ll eat.",
      question: "What would you look for on the front of the pack?",
      reply: "The number of portions and whether there’s a way to store the rest.",
      humanReply: "The serving size is useful, but first I’d check what I would need to buy alongside it.",
      comparison: "The virtual example prioritises portions and storage. The human example asks about the rest of the shopping. Put both details in view and see which people reach for first.",
      check: "Show single- and two-portion packs and ask people how they would actually use each one."
    },
    {
      name: "Dev Malik", perspective: "Shops between shifts",
      routine: "I’ll buy a sandwich between shifts. If I’m cooking after work, I look for something I can make in one pan.",
      response: "I’d try it on a workday if I knew how much washing up it needed. That’s the part I forget to check.",
      question: "What would be a realistic way to prepare it during your week?",
      reply: "One pan if I’m at home, or something I don’t need to heat if I’m between shifts.",
      humanReply: "There’s a microwave at work, but it gets busy. I’d prepare it the night before if it kept well.",
      comparison: "One example assumes the easiest choice needs little equipment. The other can use a microwave but is working around a queue. Preparation time alone misses those different constraints.",
      check: "Ask people to walk through a recent busy day before showing the concept."
    },
    {
      name: "Leila Foster", perspective: "Plans meals for a household",
      routine: "I tend to buy a bag of pasta and use whatever vegetables we have at home.",
      response: "I want to see what I can swap. I might already have one of the ingredients.",
      question: "Where would substitution instructions help most?",
      reply: "Next to the list of ingredients. If it’s in a separate guide I won’t see it while I’m shopping.",
      humanReply: "On the recipe itself. I decide what to swap once I’ve checked what we have at home.",
      comparison: "The two examples put the same information at different points in the week. It matters whether someone plans substitutions in the shop or later in the kitchen.",
      check: "Compare a fixed recipe with a version that shows substitutions on the first page."
    },
    {
      name: "Idris Cole", perspective: "Shops on a budget",
      routine: "I’ll buy rice or tinned beans because I can stretch them across more than one meal.",
      response: "I can see the pack price, but I still have to work out what I’ll need to buy alongside it.",
      question: "What would help you compare it with your usual shop?",
      reply: "A clear list of what’s included and what I’ll need to add.",
      humanReply: "I’d see what I could use in another meal. A pack can cost more and still go further.",
      comparison: "One example compares the cost of one shop. The other accounts for leftovers across meals. An interview can show what people include in the comparison.",
      check: "Use actual shopping examples to check how people compare total costs."
    },
    {
      name: "Nora Vale", perspective: "Checks ingredient lists",
      routine: "I pick something I already know. It takes less time than reading several labels from scratch.",
      response: "The product name sounds good, but it doesn’t tell me what’s inside or how I’d use it.",
      question: "What wording would you replace first?",
      reply: "I’d put the main ingredient in the name and leave the longer story for the back.",
      humanReply: "I’d say what it is first. I can recognise the ingredient and still be unsure if this is a drink or something to add to food.",
      comparison: "Knowing the ingredient and recognising the type of product are different tasks. Try a name that makes both clear and ask people to explain what they expect.",
      check: "Read the alternative names aloud and ask what each one makes people expect."
    },
    {
      name: "Jamie Park", perspective: "Likes trying new drinks",
      routine: "If I only have a few minutes, I’ll pick up a wrap and a drink where I can see what’s inside.",
      response: "I’d like to know what it tastes like. I can’t picture that from the description.",
      question: "What would give you a better sense of the flavour?",
      reply: "Something familiar to compare it with, and whether it’s more tart or sweet.",
      humanReply: "I can work out whether I like it from a taste. What I can’t tell from the description is whether it’s still or sparkling.",
      comparison: "The virtual example wants a familiar description. The human example wants a factual detail first. A tasting session could help distinguish questions about flavour from questions about the product.",
      check: "Ask people to explain each flavour description before they try a sample."
    }
  ];
  const humanPeople = [
    { name: "Sasha Morgan", perspective: "Example workshop guest", routine: "I’ll pick up soup and bread. It’s a quick meal, and I can use the rest of the loaf later." },
    { name: "Alex Quinn", perspective: "Example workshop guest", routine: "I look for microwave rice and something I can eat with it during a short break." },
    { name: "Robin Lane", perspective: "Example workshop guest", routine: "I’ll get fresh bread and make sandwiches with whatever’s already in the fridge." }
  ];
  const people = [...virtualPeople, ...humanPeople];
  const completionOrder = [
    virtualPeople[0], humanPeople[0], virtualPeople[1], virtualPeople[2], humanPeople[1],
    virtualPeople[3], virtualPeople[4], humanPeople[2], virtualPeople[5]
  ];
  const stages = [
    { at: 0, title: "Preparing participant backstories", detail: "Setting up both fictional participant groups." },
    { at: 4000, title: "Facilitating activities", detail: "Both groups receive the same prompts. Everyone finishes the activity before the workshop moves on." },
    { at: 34000, title: "Questioning responses", detail: "Comparing prepared exchanges from both groups." },
    { at: 39500, title: "Reviewing outputs", detail: "Organising example notes and questions." },
    { at: 45000, title: "Complete", detail: "The example workshop has finished." }
  ];
  const checklistSteps = stages.slice(0, -1).map((stage) => {
    const item = element("li", "aw-run-step");
    const label = element("small");
    item.append(element("span", "", stage.title), label);
    runChecklist.append(item);
    return { item, label };
  });
  const runtime = stages.at(-1).at;
  const activityStart = stages[1].at;
  const activityWindow = (stages[2].at - activityStart) / replayActivityCount;
  const activityNodes = [];
  const participantProgress = new Map(people.map((person) => [person, { strips: [], row: null }]));
  let playState = "idle";
  let elapsed = 0;
  let startedAt = 0;

  function element(tag, className, text) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text !== undefined) item.textContent = text;
    return item;
  }

  function button(label, className, action) {
    const item = element("button", className, label);
    item.type = "button";
    item.addEventListener("click", action);
    return item;
  }

  function replaceText(node, text) {
    if (node.textContent !== text) node.textContent = text;
  }

  function activateTab(tab, moveFocus) {
    tabs.forEach((item) => {
      const selected = item === tab;
      item.setAttribute("aria-selected", String(selected));
      item.tabIndex = selected ? 0 : -1;
    });
    panels.forEach((panel) => { panel.hidden = panel.dataset.awPanel !== tab.dataset.awTab; });
    if (moveFocus) tab.focus();
  }

  function bindTabs() {
    tabs.forEach((tab, index) => {
      const panel = panels.find((item) => item.dataset.awPanel === tab.dataset.awTab);
      tab.id ||= `aw-tab-${tab.dataset.awTab}`;
      panel.id ||= `aw-panel-${tab.dataset.awTab}`;
      tab.setAttribute("aria-controls", panel.id);
      panel.setAttribute("aria-labelledby", tab.id);
      tab.addEventListener("click", () => activateTab(tab, false));
      tab.addEventListener("keydown", (event) => {
        const targetIndices = {
          ArrowLeft: (index + tabs.length - 1) % tabs.length,
          ArrowRight: (index + 1) % tabs.length,
          Home: 0, End: tabs.length - 1
        };
        if (!Object.hasOwn(targetIndices, event.key)) return;
        event.preventDefault();
        activateTab(tabs[targetIndices[event.key]], true);
      });
    });
    activateTab(tabs.find((tab) => tab.getAttribute("aria-selected") === "true") || tabs[0], false);
  }

  function setTheme(theme) {
    frame.dataset.theme = theme;
    const alternate = theme === "dark" ? "light" : "dark";
    const label = `Switch to ${alternate} mode`;
    themeButton.setAttribute("aria-label", label);
    themeButton.title = label;
    themeButton.querySelectorAll("[data-aw-theme-icon]").forEach((icon) => {
      icon.toggleAttribute("hidden", icon.dataset.awThemeIcon !== alternate);
    });
  }

  function fitFrame() {
    const minimumWidth = parseFloat(getComputedStyle(frame).minInlineSize);
    const scale = Math.min(1, preview.getBoundingClientRect().width / (minimumWidth || frame.offsetWidth));
    if (!Number.isFinite(scale) || scale <= 0) return;
    preview.style.setProperty("--aw-scale", scale);
    if (mobileNote) mobileNote.hidden = scale >= 1;
  }

  function field(label, value, onChange, type = "input", choices) {
    const wrapper = element("label", "aw-field");
    const control = element(type);
    if (type === "select") {
      control.setAttribute("aria-label", label);
      choices.forEach((choice) => control.append(element("option", "", choice)));
    } else {
      control.maxLength = type === "textarea" ? 480 : 160;
      if (type === "textarea") control.rows = 2;
    }
    control.value = value;
    control.addEventListener("input", () => onChange(control.value));
    wrapper.append(element("span", "", label), control);
    return wrapper;
  }

  function renderActivity(activity, index) {
    const card = element("section", "aw-activity");
    card.dataset.awTone = tones[index % tones.length];
    card.setAttribute("aria-label", `Activity ${index + 1}`);
    const header = element("header", "aw-activity-header");
    const state = element("span", "aw-activity-state");
    const number = String(index + 1).padStart(2, "0");
    header.append(element("span", "aw-activity-number", `Activity ${number}`), state);

    const title = field("Activity name", activity.title, (value) => { activity.title = value; });
    const goal = field("Activity goal", activity.goal, (value) => { activity.goal = value; }, "textarea");
    const format = field("Output format", activity.format, (value) => { activity.format = value; }, "select", formats);
    const questions = element("div", "aw-questions");
    function appendQuestion(question, questionIndex) {
      const entry = field(`Question ${questionIndex + 1}`, question, (value) => { activity.questions[questionIndex] = value; }, "textarea");
      entry.classList.add("aw-question");
      questions.append(entry);
      return entry.querySelector("textarea");
    }
    activity.questions.forEach(appendQuestion);
    const add = button("Add question", "aw-add-question", () => {
      activity.questions.push("");
      appendQuestion("", activity.questions.length - 1).focus();
    });
    const followup = field("Facilitator follow-up", activity.followup, (value) => { activity.followup = value; }, "textarea");
    card.append(header, title, goal, format, questions, add, followup);
    taskList.append(card);
    activityNodes.push(state);
    if (index >= replayActivityCount) {
      state.dataset.awState = "queued";
      state.textContent = "Draft";
    }
    return title.querySelector("input");
  }

  function activityStrip(person, compact, tag = "div") {
    const strip = element(tag, "aw-person-mosaic");
    strip.setAttribute("role", "group");
    strip.setAttribute("aria-label", `${person.name} activity progress`);
    if (compact) strip.title = person.name;
    const cells = tones.map((tone, index) => {
      const pill = element("span", "aw-mosaic-pill");
      pill.dataset.awTone = tone;
      pill.setAttribute("role", "img");
      const activityName = `Activity ${index + 1}`;
      pill.append(element("span", "aw-mosaic-name", String(index + 1)));
      strip.append(pill);
      return { pill, activityName };
    });
    participantProgress.get(person).strips.push(cells);
    return strip;
  }

  function renderMosaic(groupPeople, group) {
    group.replaceChildren(...groupPeople.map((person) => activityStrip(person, true)));
  }

  function renderParticipants() {
    function group(heading, people, virtual) {
      const section = element("section", "aw-participant-group");
      const title = element("h5", "", heading);
      title.id = virtual ? "aw-virtual-heading" : "aw-human-heading";
      const table = element("table");
      table.setAttribute("aria-labelledby", title.id);
      const header = table.createTHead().insertRow();
      ["Name", "Perspective", "Activity progress", "Replay status"].forEach((label) => {
        const column = element("th", "", label);
        column.scope = "col";
        header.append(column);
      });
      const body = table.createTBody();
      people.forEach((person, index) => {
        const row = body.insertRow();
        const personCell = row.insertCell();
        personCell.className = "aw-person-cell";
        const initials = person.name.split(" ").map((word) => word[0]).join("");
        const avatar = element("span", "aw-avatar", initials);
        avatar.dataset.awTone = tones[index % tones.length];
        avatar.setAttribute("aria-hidden", "true");
        personCell.append(avatar, element("span", "", person.name));
        row.insertCell().textContent = person.perspective;
        row.insertCell().append(activityStrip(person, false));
        const indicator = element("span", "aw-participant-state", "Queued");
        indicator.dataset.awState = "queued";
        indicator.dataset.awTone = tones[index % tones.length];
        row.insertCell().append(indicator);
        participantProgress.get(person).row = indicator;
      });
      section.append(title, table);
      return section;
    }

    content("participants").replaceChildren(
      element("p", "aw-panel-note", "Both groups are fictional in this replay. In the concept, people and virtual participants would receive the same activities, so the facilitator could compare their responses."),
      group("Virtual participants", virtualPeople, true),
      group("Human participants", humanPeople, false)
    );
  }

  function responseSection(title, text) {
    const section = element("section", "aw-review-section");
    section.append(element("h6", "", title), element("p", "", text));
    return section;
  }

  function renderInterrogations() {
    const notebook = content("interrogations");
    const roster = find("notebook-roster", notebook);
    const page = find("notebook-page", notebook);
    const lensThread = find("lens-thread", notebook);
    const lensForm = find("lens-form", notebook);
    const lensInput = find("lens-input", notebook);
    const lensContext = find("lens-context", notebook);
    const selectors = new Map();
    const notes = new Map(people.map((person) => [person, {
      feedback: new Map(),
      followups: [],
      draft: ""
    }]));
    const routinePrompt = activities[0].questions[0];
    const activityTitles = [activities[0].title, activities[1].title];
    let selected = virtualPeople[0];

    function exchangeFor(person) {
      const humanIndex = humanPeople.indexOf(person);
      return humanIndex === -1 ? person : virtualPeople[humanIndex];
    }

    function comparisonDetails(exchange) {
      const disclosure = element("details", "aw-notebook-compare");
      const comparison = element("div", "aw-review-comparison");
      const counterpart = humanPeople[virtualPeople.indexOf(exchange) % humanPeople.length];
      const virtualResponse = responseSection("Virtual response", exchange.reply);
      const humanResponse = responseSection("Human response", exchange.humanReply);
      [[virtualResponse, exchange], [humanResponse, counterpart]].forEach(([response, participant]) => {
        response.classList.add("aw-review-response");
        response.prepend(element("p", "aw-review-meta", `${participant.name} · Fictional example`));
      });
      comparison.append(virtualResponse, humanResponse);
      disclosure.append(
        element("summary", "", "Compare responses"),
        responseSection("Initial virtual response", exchange.response),
        comparison,
        responseSection("Facilitator’s comparison", exchange.comparison),
        responseSection("What to check with people", exchange.check)
      );
      return disclosure;
    }

    function feedbackEditor(person, activityIndex) {
      const activityFeedback = notes.get(person).feedback;
      if (!activityFeedback.has(activityIndex)) activityFeedback.set(activityIndex, { text: "", draft: "" });
      const entry = activityFeedback.get(activityIndex);
      const disclosure = element("details", "aw-notebook-feedback");
      const summary = element("summary");
      const saved = element("p", "aw-feedback-saved");
      const form = element("form");
      const input = field("Written feedback", entry.draft, (value) => { entry.draft = value; }, "textarea");
      const text = input.querySelector("textarea");
      const save = element("button", "aw-button", "Save feedback");
      text.required = true;
      save.type = "submit";

      function updateFeedback() {
        summary.textContent = entry.text ? "Edit feedback" : "Add feedback";
        saved.textContent = entry.text;
        saved.hidden = !entry.text;
      }

      form.addEventListener("submit", (event) => {
        event.preventDefault();
        text.value = text.value.trim();
        if (!text.reportValidity()) return;
        entry.text = text.value;
        entry.draft = text.value;
        updateFeedback();
        disclosure.open = false;
        summary.focus();
      });
      form.append(input, save);
      disclosure.append(summary, form);
      updateFeedback();
      return [saved, disclosure];
    }

    function note(person, activityIndex, prompt, answer) {
      const section = element("section", "aw-notebook-activity");
      section.dataset.awTone = tones[activityIndex];
      const body = element("div", "aw-notebook-note");
      body.append(
        element("p", "aw-notebook-prompt", prompt),
        element("p", "aw-notebook-response", answer),
        ...feedbackEditor(person, activityIndex)
      );
      section.append(element("h6", "", activityTitles[activityIndex]), body);
      return { section, body };
    }

    function renderPage(person, exchange) {
      const human = humanPeople.includes(person);
      const heading = element("header", "aw-notebook-page-heading");
      heading.append(
        element("h5", "", person.name),
        element("p", "", `${human ? "Fictional human participant" : "Fictional virtual participant"} · ${person.perspective}`)
      );
      const routine = note(person, 0, routinePrompt, person.routine);
      const ideas = note(person, 1, exchange.question, human ? exchange.humanReply : exchange.reply);
      ideas.body.append(comparisonDetails(exchange));
      page.replaceChildren(
        heading, routine.section, ideas.section,
        element("p", "aw-notebook-footnote", "These responses are prepared examples. Written feedback stays in this demo.")
      );
    }

    function lensMessage(speaker, label, text) {
      const message = element("div", "aw-lens-message");
      message.dataset.awSpeaker = speaker;
      message.append(element("small", "", label), element("p", "", text));
      return message;
    }

    function renderLens(person, exchange) {
      const record = notes.get(person);
      lensContext.textContent = `Follow-up notes for ${person.name}`;
      lensInput.value = record.draft;
      lensThread.replaceChildren(
        lensMessage("example", "Prepared follow-up prompt", exchange.question),
        lensMessage("example", "Prepared example reply", humanPeople.includes(person) ? exchange.humanReply : exchange.reply),
        ...record.followups.map((text) => lensMessage("user", "Your follow-up", text))
      );
      if (record.followups.length) {
        lensThread.append(lensMessage("example", "Prepared research suggestion", exchange.check));
      }
    }

    function selectPerson(person) {
      selected = person;
      selectors.forEach((control, option) => control.setAttribute("aria-pressed", String(option === person)));
      const exchange = exchangeFor(person);
      renderPage(person, exchange);
      renderLens(person, exchange);
    }

    function participantGroup(title, groupPeople) {
      const group = element("section", "aw-notebook-group");
      const options = element("div", "aw-notebook-people");
      groupPeople.forEach((person, index) => {
        const control = button("", "aw-notebook-person", () => selectPerson(person));
        control.setAttribute("aria-controls", page.id);
        const initials = person.name.split(" ").map((word) => word[0]).join("");
        const avatar = element("span", "aw-avatar", initials);
        avatar.dataset.awTone = tones[index % tones.length];
        avatar.setAttribute("aria-hidden", "true");
        const copy = element("span", "aw-notebook-person-copy");
        copy.append(element("strong", "", person.name), element("small", "", person.perspective));
        const strip = activityStrip(person, false, "span");
        strip.setAttribute("aria-hidden", "true");
        control.append(avatar, copy, strip);
        selectors.set(person, control);
        options.append(control);
      });
      group.append(element("h6", "", title), options);
      return group;
    }

    page.id ||= "aw-notebook-entry";
    roster.append(
      participantGroup("Virtual participants", virtualPeople),
      participantGroup("Human participants", humanPeople)
    );
    lensInput.addEventListener("input", () => { notes.get(selected).draft = lensInput.value; });
    lensForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const followup = lensInput.value.trim();
      if (!followup) return;
      const record = notes.get(selected);
      record.followups.push(followup);
      record.draft = "";
      renderLens(selected, exchangeFor(selected));
      lensInput.focus();
    });
    selectPerson(selected);
  }

  function setIndicator(node, state, label) {
    if (node.dataset.awState !== state) node.dataset.awState = state;
    replaceText(node, label);
  }

  function updateParticipantProgress() {
    completionOrder.forEach((person, rank) => {
      const { strips, row } = participantProgress.get(person);
      let personActivitiesDone = 0;
      let isWorking = false;
      for (let index = 0; index < replayActivityCount; index += 1) {
        const activityElapsed = elapsed - activityStart - index * activityWindow;
        const activeDuration = activityWindow * (rank + 1) / people.length;
        const ready = activityElapsed >= activeDuration;
        const active = activityElapsed >= 0 && !ready;
        const state = ready ? "ready" : active ? "active" : "queued";
        const label = ready ? "Complete" : active ? "In progress" : "Queued";
        const fill = ready ? 100 : Math.floor(Math.max(0, activityElapsed / activeDuration) * 100);
        if (ready) personActivitiesDone += 1;
        isWorking ||= active;

        strips.forEach((cells) => {
          const { pill, activityName } = cells[index];
          if (pill.dataset.awState !== state) {
            pill.dataset.awState = state;
            pill.setAttribute("aria-label", `${activityName} · ${label}`);
          }
          const formatted = `${fill}%`;
          if (pill.style.getPropertyValue("--aw-fill") !== formatted) pill.style.setProperty("--aw-fill", formatted);
        });
      }
      const isDone = personActivitiesDone === replayActivityCount;
      const rowState = isDone ? "ready" : isWorking ? "active" : "queued";
      const rowLabel = isDone ? "Finished" : isWorking ? "In progress" : personActivitiesDone ? "Waiting" : "Queued";
      setIndicator(row, rowState, rowLabel);
    });
  }

  function renderProgress() {
    const stageIndex = playState === "idle" ? -1 : stages.findLastIndex((stage) => elapsed >= stage.at);
    const activeStage = stages[stageIndex];
    progress.value = Math.min(100, elapsed / runtime * 100);
    replaceText(phase, activeStage?.title || "Ready to run");
    replaceText(status, activeStage?.detail || "Run the simulation to follow the workshop stages.");
    replaceText(runStatus, activeStage?.detail || "");
    checklistSteps.forEach(({ item, label }, index) => {
      const state = index < stageIndex ? "ready" : index === stageIndex ? "active" : "queued";
      if (item.dataset.awState !== state) item.dataset.awState = state;
      replaceText(label, { ready: "Complete", active: "In progress", queued: "Waiting" }[state]);
    });
    const activitiesDone = Math.floor(Math.max(0, Math.min(elapsed - activityStart, activityWindow * replayActivityCount)) / activityWindow);
    replaceText(completed, `${activitiesDone} / ${replayActivityCount}`);
    replaceText(estimate, `${Math.ceil((runtime - elapsed) / 1000)} sec`);

    activityNodes.slice(0, replayActivityCount).forEach((indicator, index) => {
      const ready = index < activitiesDone;
      const active = index === activitiesDone && elapsed >= activityStart;
      setIndicator(indicator, ready ? "ready" : active ? "active" : "queued", ready ? "Reviewed" : active ? "In progress" : "Queued");
    });

    updateParticipantProgress();
  }

  function setPlayState(state) {
    playState = state;
    frame.dataset.awReplayState = state;
    runButton.textContent = {
      idle: "Run simulation", running: "Simulation running", complete: "Replay simulation"
    }[state];
    runButton.disabled = state === "running";
  }

  function advance(now) {
    elapsed = Math.max(0, Math.min(runtime, now - startedAt));
    if (elapsed >= runtime) setPlayState("complete");
    renderProgress();
    if (playState === "running") window.requestAnimationFrame(advance);
  }

  function startReplay() {
    runOverlay.hidden = false;
    frame.inert = true;
    runDialog.show();
    elapsed = 0;
    setPlayState("running");
    startedAt = performance.now();
    renderProgress();
    window.requestAnimationFrame(advance);
    runDialog.scrollIntoView({ block: "nearest", behavior: "instant" });
  }

  function updateActivityLimit() {
    replaceText(activityLimit, `${activities.length} of ${maxActivities} activities`);
    addActivity.disabled = activities.length >= maxActivities;
  }

  function bindSetupChat() {
    const study = document.querySelector("[data-aw-chat-study]");
    if (!study) return;

    const chat = find("chat", study);
    const log = find("chat-log", chat);
    const history = find("chat-history", chat);
    const earlier = find("chat-history-list", history);
    const form = find("chat-form", chat);
    const suggestions = find("chat-suggestions", form);
    const composer = find("chat-composer", form);
    const fields = find("chat-fields", composer);
    const composerToggle = find("chat-composer-toggle", composer);
    const label = find("chat-label", composer);
    const input = find("chat-input", composer);
    const send = find("chat-send", composer);
    const chatStatus = find("chat-status", composer);
    const next = find("chat-next", form);
    const steps = [
      {
        label: "Workshop goal",
        question: "What do you want to achieve with your workshop? Type a goal or choose a suggestion to get started.",
        suggestions: ["Explore brand positioning", "Validate a product idea"]
      },
      {
        label: "Primary objective",
        question: "What’s your primary objective? You could look at how to stand out, which audience to reach, or where to expand.",
        suggestions: ["Market differentiation", "Audience targeting", "Business expansion"]
      },
      {
        label: "Ideal audience",
        question: "Who would you like to hear from? Think about their interests, location, or the situations they’re in.",
        suggestions: ["Adults over 50 interested in wellness", "People exploring new wellness products"]
      },
      {
        label: "Market focus",
        question: "Would you like to focus on existing customers or explore new market opportunities?",
        suggestions: ["Existing customers", "New market opportunities"]
      },
      {
        label: "Constraints",
        question: "Are there any constraints, such as a region or channel you’d like the workshop to focus on?",
        suggestions: ["Focus on online shoppers", "No constraints"]
      },
      {
        label: "Measure of success",
        question: "What would success look like for this workshop?",
        suggestions: ["Brand perception", "Engagement rate", "Conversion potential"]
      }
    ];
    let stepIndex = 0;
    let replyTimer;
    let thinkingTimer;

    function setChatState(state, message) {
      chat.dataset.awChatState = state;
      replaceText(chatStatus, message);
    }

    function addMessage(speaker, message) {
      const bubble = element("li", "aw-chat-message");
      bubble.dataset.awChatSpeaker = speaker;
      bubble.append(element("small", "", speaker === "assistant" ? "Workshop assistant" : "You"), element("p", "", message));
      log.append(bubble);
    }

    function updateDraft() {
      const hasDraft = Boolean(input.value.trim());
      send.disabled = !hasDraft;
      if (hasDraft) setChatState("drafting", "Drafting");
      else if (stepIndex) setChatState("reply", "Reply ready");
      else setChatState("ready", "Ready");
    }

    function setComposerCollapsed(collapsed) {
      fields.hidden = collapsed;
      composer.toggleAttribute("data-aw-chat-collapsed", collapsed);
      composerToggle.setAttribute("aria-expanded", String(!collapsed));
      if (collapsed) composerToggle.removeAttribute("aria-label");
      else composerToggle.setAttribute("aria-label", "Collapse message box");
    }

    function showQuestion() {
      const step = steps[stepIndex];
      addMessage("assistant", step.question);
      replaceText(label, step.label);
      suggestions.replaceChildren(...step.suggestions.map((choice) => button(choice, "aw-chat-suggestion", () => {
        setComposerCollapsed(false);
        input.value = choice;
        updateDraft();
        input.focus();
      })));
      suggestions.hidden = false;
      input.readOnly = false;
      updateDraft();
    }

    function resetChat() {
      window.clearTimeout(replyTimer);
      window.clearTimeout(thinkingTimer);
      stepIndex = 0;
      earlier.replaceChildren();
      history.open = false;
      history.hidden = true;
      log.replaceChildren();
      input.value = "";
      composer.removeAttribute("data-aw-chat-corner");
      setComposerCollapsed(false);
      composer.hidden = false;
      next.hidden = true;
      showQuestion();
    }

    composer.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      const bounds = composer.getBoundingClientRect();
      const distance = Math.hypot(bounds.right - event.clientX, event.clientY - bounds.top);
      composer.toggleAttribute("data-aw-chat-corner", distance <= 56);
    });
    composer.addEventListener("pointerleave", () => composer.removeAttribute("data-aw-chat-corner"));
    composerToggle.addEventListener("click", () => {
      const collapsed = !fields.hidden;
      setComposerCollapsed(collapsed);
      (collapsed ? composerToggle : input).focus({ preventScroll: true });
    });
    input.addEventListener("input", updateDraft);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const draft = input.value.trim();
      if (!draft || input.readOnly) return;

      earlier.append(...log.children);
      history.hidden = false;
      addMessage("visitor", draft);
      input.value = "";
      input.readOnly = true;
      input.focus({ preventScroll: true });
      send.disabled = true;
      suggestions.hidden = true;
      setChatState("working", "Preparing a reply…");
      thinkingTimer = window.setTimeout(() => {
        setChatState("thinking", "Still preparing a reply…");
      }, 2200);

      replyTimer = window.setTimeout(() => {
        window.clearTimeout(thinkingTimer);
        stepIndex += 1;
        if (stepIndex < steps.length) {
          showQuestion();
          return;
        }
        addMessage("assistant", "Your example setup is ready. Proceed to see how participants were configured in the workshop.");
        const focusNext = composer.contains(document.activeElement);
        setChatState("complete", "Workshop setup ready");
        composer.hidden = true;
        next.hidden = false;
        if (focusNext) next.focus();
      }, stepIndex === steps.length - 1 ? 4400 : 850);
    });

    find("chat-reset", chat).addEventListener("click", () => {
      resetChat();
      input.focus();
    });
    next.addEventListener("click", () => {
      const participants = tabs.find((tab) => tab.dataset.awTab === "participants");
      const showParticipants = () => {
        activateTab(participants, false);
        participants.focus({ preventScroll: true });
        frame.scrollIntoView({ block: "start", behavior: "instant" });
      };
      if (runOverlay.hidden) {
        showParticipants();
      } else {
        runDialog.addEventListener("close", showParticipants, { once: true });
        if (runDialog.open) runDialog.close();
      }
    });

    resetChat();
    study.hidden = false;
  }

  addActivity.addEventListener("click", () => {
    if (activities.length >= maxActivities) return;
    const activity = { title: "", goal: "", format: formats[0], questions: [""], followup: "" };
    activities.push(activity);
    renderActivity(activity, activities.length - 1).focus();
    updateActivityLimit();
  });
  themeButton.addEventListener("click", () => setTheme(frame.dataset.theme === "dark" ? "light" : "dark"));

  let toolsPinned = false;

  function setPlatformViewsOpen(open) {
    platformViews.hidden = !open;
    toolsToggle.setAttribute("aria-expanded", String(open));
  }

  function closePlatformViews() {
    toolsPinned = false;
    setPlatformViewsOpen(false);
  }

  tools.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") setPlatformViewsOpen(true);
  });
  tools.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse" && !toolsPinned) setPlatformViewsOpen(false);
  });
  toolsToggle.addEventListener("click", () => {
    toolsPinned = !toolsPinned;
    setPlatformViewsOpen(toolsPinned);
  });
  tools.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !tools.contains(event.relatedTarget)) closePlatformViews();
  });
  document.addEventListener("pointerdown", (event) => {
    if (!platformViews.hidden && !tools.contains(event.target)) closePlatformViews();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || platformViews.hidden) return;
    closePlatformViews();
    if (tools.contains(document.activeElement)) {
      event.preventDefault();
      toolsToggle.focus();
    }
  });
  runButton.addEventListener("click", startReplay);
  runDialog.addEventListener("keydown", (event) => {
    if (event.key === "Escape") runDialog.close();
  });
  runDialog.addEventListener("close", () => {
    runOverlay.hidden = true;
    frame.inert = false;
    const focusTarget = runButton.disabled ? tabs.find((tab) => tab.getAttribute("aria-selected") === "true") : runButton;
    focusTarget.focus({ preventScroll: true });
  });

  bindTabs();
  setTheme("dark");
  activities.forEach(renderActivity);
  updateActivityLimit();
  renderMosaic(virtualPeople, find("virtual-mosaic"));
  renderMosaic(humanPeople, find("human-mosaic"));
  renderParticipants();
  renderInterrogations();
  replaceText(find("virtual-count"), String(virtualPeople.length));
  replaceText(find("human-count"), String(humanPeople.length));
  setPlayState("idle");
  renderProgress();
  demo.hidden = false;
  bindSetupChat();
  fitFrame();
  new ResizeObserver(fitFrame).observe(preview);
})();
