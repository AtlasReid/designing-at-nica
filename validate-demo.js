(() => {
  const workbench = document.querySelector("[data-validate-demo]");
  if (!workbench) return;

  const find = (name) => workbench.querySelector(`[data-vv-${name}]`);
  const roster = find("participants");
  const taskTree = find("tasks");
  const activityLibrary = find("activity-library");
  const goal = find("goal");
  const goalError = find("goal-error");
  const count = find("count");
  const ageMin = find("age-min");
  const ageMax = find("age-max");
  const ageError = find("age-error");
  const ageSummary = find("age-summary");
  const region = find("region");
  const objective = find("objective");
  const timeLimit = find("time");
  const dependencies = find("dependencies");
  const runButton = find("run");
  const resetButton = find("reset");
  const participantsReady = find("participants-ready");
  const workshopReady = find("workshop-ready");
  const notice = find("notice");
  const noticeTitle = find("notice-title");
  const noticeAction = find("notice-action");
  const status = find("status");
  const progress = find("progress");
  const overviewProgress = find("overview-progress");
  const setupScreen = find("setup-screen");
  const results = find("results");
  const resultsTitle = find("results-title");
  const phases = [...workbench.querySelectorAll("[data-vv-phase]")];
  const windowSections = workbench.querySelectorAll("[data-vv-window]");
  const preview = find("preview");
  const frame = preview.querySelector(".vv-workbench");
  const mobileNote = find("mobile-note");
  const overlay = find("overlay");
  const overlayView = find("overlay-view");
  const dialog = find("dialog");
  const dialogCrumb = find("dialog-crumb");
  const dialogTitle = find("dialog-title");
  const dialogContent = find("dialog-content");
  const dialogActions = find("dialog-actions");
  const dialogClose = find("dialog-close");

  const participantExamples = [
    {
      name: "Priya Shah", role: "Community organiser", color: "#514280",
      tags: ["Community events", "Accessibility"],
      about: "Priya organises events at a community centre. She needs clear venue and access details before she can share an invitation with her neighbours.",
      experience: "Plans volunteer-led events and writes notices for local groups.",
      prompt: "Look for practical details missing from the invitation."
    },
    {
      name: "Graham Bell", role: "First-time visitor", color: "#405c80",
      tags: ["Beginner", "Cost"],
      about: "Graham has a broken lamp at home and has never been to a repair session. He would want to know what it costs and whether he needs to bring tools.",
      experience: "Retired library assistant who is learning to make small repairs.",
      prompt: "Read the invitation as someone who has never repaired anything before."
    },
    {
      name: "Amina Cole", role: "Repair volunteer", color: "#6e4871",
      tags: ["Repair skills", "Safety"],
      about: "Amina volunteers at repair events. She wants the invitation to make clear which items the team can help with and what happens if a repair is unsafe.",
      experience: "Helps visitors diagnose simple faults and find repair guides.",
      prompt: "Identify anything the invitation might promise that a volunteer cannot guarantee."
    },
    {
      name: "Marta Silva", role: "Busy parent", color: "#2c625d",
      tags: ["Time", "Planning"],
      about: "Marta wants to repair a radio but has limited time at weekends. She looks for booking details and an idea of how long a visit might take.",
      experience: "Balances shift work with weekend family plans.",
      prompt: "Consider what you would need to know before setting aside time to attend."
    },
    {
      name: "George Reid", role: "Neighbourhood volunteer", color: "#744b46",
      tags: ["Outreach", "Plain language"],
      about: "George helps share event notices around his neighbourhood and looks for wording that is easy to explain in a conversation.",
      experience: "Distributes printed notices at neighbourhood venues.",
      prompt: "Explain the invitation to a neighbour in your own words."
    },
    {
      name: "Nadia Khan", role: "Returning visitor", color: "#405b72",
      tags: ["Booking", "Materials"],
      about: "Nadia has attended a sewing repair session. She wonders whether the next event will have supplies for mending other kinds of items.",
      experience: "Has used a community sewing machine with volunteer support.",
      prompt: "Look for details about tools and supplies available on site."
    },
    {
      name: "Ben Patel", role: "Event host", color: "#626241",
      tags: ["Facilities", "Capacity"],
      about: "Ben schedules bookings for a shared venue. He needs visitors to know when to turn up and what to do when all the repair tables are occupied.",
      experience: "Manages a small timetable of volunteer-led activities.",
      prompt: "Consider whether the message prepares visitors for a busy session."
    },
    {
      name: "Eleanor James", role: "Occasional visitor", color: "#625172",
      tags: ["Travel", "Access"],
      about: "Eleanor plans trips by bus and likes to know whether someone can help carry a larger item into the venue.",
      experience: "Attends classes at local community venues when transport is convenient.",
      prompt: "Identify the access details you would look for before leaving home."
    }
  ];

  const activityExamples = [
    {
      id: "first-read", group: "Understand the message", title: "First impressions",
      instruction: "Read the invitation once and describe what you think will happen at the event.",
      material: "Workshop invitation", question: "What do you think you can bring, and what kind of help would you expect?"
    },
    {
      id: "find-gaps", group: "Understand the message", title: "Find missing information",
      instruction: "List what you would need to know before deciding whether to attend.",
      material: "Workshop invitation", question: "Would you need to know about cost, booking or tools before coming?"
    },
    {
      id: "compare-wording", group: "Compare the wording", title: "Compare two invitations",
      instruction: "Read a second version of the invitation. Identify one detail it explains more clearly.",
      material: "Bring a small broken household item. Volunteers will help you try to repair it.",
      question: "Which version makes the kind of help on offer clearer? What would you ask next?"
    },
    {
      id: "follow-up", group: "Plan follow-up research", title: "Write a follow-up question",
      instruction: "Turn one point of confusion into an open question for a real focus group.",
      material: "Notes from the first reading", question: "What would you do next after reading the invitation, and why?"
    },
    {
      id: "walk-through", group: "Plan follow-up research", title: "Walk through a visit",
      instruction: "Imagine deciding what to bring, travelling to the venue and checking in. Note where you would need more information.",
      material: "Workshop invitation", question: "At what point would you look for details about access, timing or booking?"
    }
  ];

  const setupControls = [goal, count, ageMin, ageMax, region, objective, timeLimit, dependencies];
  const initialSetup = setupControls.map((control) => control.type === "checkbox" ? control.checked : control.value);
  let people;
  let activities;
  let opener;
  let running = false;
  let timerId;
  let setupPhase = "workshop";
  let resultsReady = false;

  function element(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.textContent = content;
    return node;
  }

  function button(label, action, className = "vv-button") {
    const node = element("button", className, label);
    node.type = "button";
    if (action) node.addEventListener("click", action);
    return node;
  }

  function selectText(select) {
    return select.selectedOptions[0]?.textContent.trim() || select.value;
  }

  function visiblePeople() {
    return people.slice(0, Number(count.value));
  }

  function setPhase(name) {
    const activeIndex = phases.findIndex((phase) => phase.dataset.vvPhase === name);
    phases.forEach((phase, index) => {
      if (index === activeIndex) phase.setAttribute("aria-current", "step");
      else phase.removeAttribute("aria-current");
      phase.classList.toggle("is-complete", index < activeIndex);
    });
  }

  function updateActivityProgress(completed) {
    if (overviewProgress) overviewProgress.textContent = `${completed} of ${activities.length} activities reviewed`;
  }

  function setFieldState(control, valid) {
    control.closest(".vv-input-shell").dataset.state = valid ? "ready" : "invalid";
    control.setAttribute("aria-invalid", String(!valid));
  }

  function setReadiness(tile, ready) {
    tile.dataset.state = ready ? "ready" : "pending";
    tile.querySelector(".vv-check-icon").textContent = ready ? "✓" : "!";
    tile.querySelector("small").textContent = ready ? "Ready" : "Check setup";
  }

  function updateValidation() {
    const minValid = ageMin.validity.valid;
    const maxValid = ageMax.validity.valid;
    const reversed = minValid && maxValid && ageMax.valueAsNumber < ageMin.valueAsNumber;
    const agesValid = minValid && maxValid && !reversed;
    const goalValid = Boolean(goal.value.trim());
    setFieldState(ageMin, minValid && !reversed);
    setFieldState(ageMax, maxValid && !reversed);
    setFieldState(goal, goalValid);
    ageError.hidden = agesValid;
    ageError.textContent = reversed ? "The end age must be at least the start age." : "Enter two ages as whole numbers of 0 or more.";
    goalError.hidden = goalValid;
    ageSummary.textContent = agesValid ? `${ageMin.value}–${ageMax.value}` : "Check the age range";
    setReadiness(participantsReady, agesValid);
    setReadiness(workshopReady, goalValid);
    runButton.disabled = running || !agesValid || !goalValid;
  }

  function updateSetup(phase) {
    setupPhase = phase;
    resultsReady = false;
    setPhase(phase);
    updateValidation();
    const title = runButton.disabled ? "Workshop setup needs attention" : "Workshop ready to run";
    if (runButton.disabled && noticeTitle.textContent !== title) notice.hidden = false;
    noticeTitle.textContent = title;
    status.textContent = runButton.disabled ? "Check the highlighted fields before running the workshop."
      : `${visiblePeople().length} fictional participants · ${activities.length} ${activities.length === 1 ? "activity" : "activities"}`;
    noticeAction.textContent = runButton.disabled ? "Check setup" : "Review setup";
    noticeAction.hidden = false;
    updateActivityProgress(0);
  }

  function avatar(person, profile = false) {
    const initials = person.name.split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join("");
    const chip = element("span", profile ? "vv-avatar vv-profile-avatar" : "vv-avatar", initials);
    chip.style.setProperty("--vv-avatar-color", person.color);
    chip.setAttribute("aria-hidden", "true");
    return chip;
  }

  function renderRoster() {
    roster.replaceChildren();
    visiblePeople().forEach((person) => {
      const personButton = button("", () => openProfile(personButton, person), "vv-person");
      personButton.setAttribute("aria-haspopup", "dialog");
      personButton.disabled = running;
      person.button = personButton;
      updatePersonButton(person);
      roster.append(personButton);
    });
    find("participant-count").textContent = visiblePeople().length;
    const rosterNote = find("roster-note");
    if (rosterNote) rosterNote.textContent = `${visiblePeople().length} fictional profiles for this walkthrough.`;
    const regionSummary = find("region-summary");
    if (regionSummary) regionSummary.textContent = selectText(region);
  }

  function updatePersonButton(person) {
    const node = person.button;
    node.setAttribute("aria-label", `${person.name}, ${person.role}${person.bookmarked ? ", bookmarked" : ""}`);
    const name = element("span", "vv-person-name", person.name);
    node.replaceChildren(avatar(person), name);
    if (person.bookmarked) {
      const mark = element("span", "vv-person-bookmark", "★");
      mark.setAttribute("aria-hidden", "true");
      node.append(mark);
    }
  }

  function renderTasks() {
    const closedGroups = new Set(
      [...taskTree.querySelectorAll("details:not([open])")].map((node) => node.dataset.group)
    );
    const groups = new Map();
    taskTree.replaceChildren();
    activities.forEach((activity) => {
      if (!groups.has(activity.group)) {
        const group = element("details", "vv-task");
        group.dataset.group = activity.group;
        group.open = !closedGroups.has(activity.group);
        group.append(element("summary", "", `Task ${groups.size + 1} · ${activity.group}`));
        taskTree.append(group);
        groups.set(activity.group, group);
      }
      const card = element("div", "vv-activity");
      const taskButton = button("Open activity", () => openActivity(taskButton, activity), "vv-button vv-secondary");
      taskButton.setAttribute("aria-label", `Open activity: ${activity.title}`);
      taskButton.setAttribute("aria-haspopup", "dialog");
      taskButton.disabled = running;
      activity.button = taskButton;
      card.append(element("h5", "", activity.title), element("p", "", activity.instruction), taskButton);
      groups.get(activity.group).append(card);
    });
    find("task-count").textContent = `${activities.length} activities`;
  }

  function renderLibrary() {
    activityLibrary.replaceChildren();
    activityExamples.slice(2).forEach((example) => {
      const item = element("div", "vv-library-item");
      const isAdded = activities.some((activity) => activity.id === example.id);
      const add = button(isAdded ? "Added" : "Add", () => {
        const activity = { ...example };
        activities.push(activity);
        renderTasks();
        renderLibrary();
        updateSetup("workshop");
        activity.button.closest("details").open = true;
        activity.button.focus();
      });
      add.setAttribute("aria-label", `${isAdded ? "Added" : "Add"} ${example.title}`);
      add.disabled = isAdded || running;
      item.append(element("strong", "", example.title), add);
      activityLibrary.append(item);
    });
  }

  function profileSection(title, content) {
    const section = element("section", "vv-profile-section");
    section.append(element("h5", "", title), element("p", "", content));
    return section;
  }

  function showProfile(person) {
    setDialogCrumb("Participants", person.name);
    dialogTitle.textContent = person.name;
    const head = element("div", "vv-profile-cover");
    head.append(avatar(person, true));
    const tags = element("div", "vv-tags");
    person.tags.forEach((tag) => tags.append(element("span", "vv-tag", tag)));
    const bookmark = button("Bookmark", () => {
      person.bookmarked = !person.bookmarked;
      bookmark.setAttribute("aria-pressed", String(person.bookmarked));
      updatePersonButton(person);
    }, "vv-button vv-secondary");
    bookmark.setAttribute("aria-pressed", String(person.bookmarked));
    dialogContent.replaceChildren(
      head, element("p", "vv-profile-role", person.role), tags,
      profileSection("About", person.about),
      profileSection("Experience", person.experience),
      profileSection("Custom prompt", person.prompt)
    );
    dialogActions.replaceChildren(bookmark, button("Edit profile", () => editProfile(person), "vv-button vv-button-primary"));
  }

  function detailForm(fields, submit) {
    const form = element("form", "vv-detail-form");
    form.id = "vv-detail-form";
    fields.forEach(({ name, label, value, multiline }) => {
      const field = element("label", "vv-detail-field");
      const control = element(multiline ? "textarea" : "input");
      control.name = name;
      control.value = value;
      control.required = true;
      control.maxLength = multiline ? 700 : 100;
      if (multiline) control.rows = 3;
      const inputShell = element("span", "vv-input-shell");
      inputShell.append(control);
      field.append(element("span", "", label), inputShell);
      const validate = () => setFieldState(control, Boolean(control.value.trim()));
      control.addEventListener("input", validate);
      validate();
      form.append(field);
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      for (const control of form.elements) {
        control.value = control.value.trim();
      }
      if (form.reportValidity()) submit(Object.fromEntries(new FormData(form)));
    });
    return form;
  }

  function showForm(form, cancel) {
    const save = button("Save", null, "vv-button vv-button-primary");
    save.type = "submit";
    save.setAttribute("form", form.id);
    dialogContent.replaceChildren(form);
    dialogActions.replaceChildren(button("Cancel", cancel), save);
    if (dialog.open) form.elements[0].focus();
  }

  function editProfile(person) {
    dialogTitle.textContent = "Edit virtual participant";
    showForm(detailForm([
      { name: "name", label: "Name", value: person.name },
      { name: "role", label: "Role", value: person.role },
      { name: "about", label: "About", value: person.about, multiline: true },
      { name: "prompt", label: "Custom prompt", value: person.prompt, multiline: true }
    ], (changes) => {
      Object.assign(person, changes);
      updatePersonButton(person);
      updateSetup("participants");
      showProfile(person);
      dialogClose.focus();
    }), () => {
      showProfile(person);
      dialogClose.focus();
    });
  }

  function openDetails(trigger) {
    opener = trigger;
    overlay.hidden = false;
    windowSections.forEach((section) => { section.inert = true; });
    dialog.show();

    // The bottom of a tall workbench can push the sticky view up under the header.
    const bounds = dialog.getBoundingClientRect();
    const inset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
    if (bounds.top < inset || bounds.bottom > window.innerHeight) {
      overlayView.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }

  function closeDetails() {
    dialog.close();
    overlay.hidden = true;
    windowSections.forEach((section) => { section.inert = false; });
    if (opener?.isConnected) opener.focus();
  }

  function openProfile(trigger, person) {
    showProfile(person);
    openDetails(trigger);
  }

  function openActivity(trigger, activity) {
    setDialogCrumb("Tasks", activity.group);
    dialogTitle.textContent = activity.title;
    showForm(detailForm([
      { name: "title", label: "Activity name", value: activity.title },
      { name: "instruction", label: "Participant instructions", value: activity.instruction, multiline: true },
      { name: "material", label: "Workshop material", value: activity.material, multiline: true },
      { name: "question", label: "Question to explore", value: activity.question, multiline: true }
    ], (changes) => {
      Object.assign(activity, changes);
      renderTasks();
      opener = activity.button;
      updateSetup("workshop");
      closeDetails();
    }), closeDetails);
    openDetails(trigger);
  }

  function setDialogCrumb(section, current) {
    const separator = element("span", "vv-crumb-separator", "›");
    separator.setAttribute("aria-hidden", "true");
    dialogCrumb.replaceChildren(
      element("span", "", "Virtual Workshop – 137"), separator,
      element("span", "", section), separator.cloneNode(true),
      element("strong", "vv-current", current)
    );
  }

  function locked(shouldLock) {
    running = shouldLock;
    setupControls.forEach((control) => { control.disabled = shouldLock; });
    updateValidation();
    roster.querySelectorAll("button").forEach((trigger) => { trigger.disabled = shouldLock; });
    taskTree.querySelectorAll("button").forEach((trigger) => { trigger.disabled = shouldLock; });
    renderLibrary();
  }

  function populateResults() {
    const questions = activities.map((activity) => {
      const item = element("li");
      item.append(element("strong", "", activity.title), element("p", "", activity.question));
      return item;
    });
    find("result-brief").textContent = goal.value.trim();
    find("result-context").textContent = `${selectText(objective)} · ${visiblePeople().length} fictional participants · ${selectText(region)} · up to ${timeLimit.value} minutes per activity · target ages ${ageSummary.textContent}`;
    find("result-flow").textContent = dependencies.checked ? "Activities build on the preceding discussion." : "Each activity can run independently.";
    find("result-questions").replaceChildren(...questions);
  }

  function openResults() {
    const focusResults = setupScreen.contains(document.activeElement);
    setupScreen.hidden = true;
    results.hidden = false;
    results.scrollTop = 0;
    setPhase("results");
    if (focusResults) resultsTitle.focus();
  }

  function backToWorkshop() {
    results.hidden = true;
    setupScreen.hidden = false;
    setPhase(setupPhase);
    runButton.focus();
  }

  function runWorkshop() {
    if (runButton.disabled) return;
    const fromRunButton = document.activeElement === runButton;
    resultsReady = false;
    locked(true);
    setPhase("simulation");

    const steps = [
      `Preparing ${visiblePeople().length} fictional participants…`,
      ...activities.map((activity) => `Reviewing activity: ${activity.title}`),
      "Preparing example questions for follow-up…"
    ];
    progress.max = steps.length;
    progress.hidden = false;
    noticeTitle.textContent = "Simulation in progress";
    noticeAction.hidden = true;
    notice.hidden = false;

    function advance(index) {
      progress.value = index;
      updateActivityProgress(Math.max(0, Math.min(index - 1, activities.length)));
      if (index === steps.length) {
        progress.hidden = true;
        populateResults();
        resultsReady = true;
        locked(false);
        noticeTitle.textContent = "Simulation complete";
        status.textContent = "Review the questions from this workshop.";
        noticeAction.textContent = "View results";
        noticeAction.hidden = false;
        openResults();
        return;
      }
      status.textContent = steps[index];
      timerId = window.setTimeout(() => advance(index + 1), 600);
    }

    advance(0);
    if (fromRunButton) status.focus({ preventScroll: true });
  }

  function resetWorkshop() {
    window.clearTimeout(timerId);
    setupControls.forEach((control, index) => {
      if (control.type === "checkbox") control.checked = initialSetup[index];
      else control.value = initialSetup[index];
    });
    people = participantExamples.map((person) => ({ ...person, bookmarked: false }));
    activities = activityExamples.slice(0, 2).map((activity) => ({ ...activity }));
    taskTree.replaceChildren();
    locked(false);
    renderRoster();
    renderTasks();
    results.hidden = true;
    setupScreen.hidden = false;
    progress.hidden = true;
    progress.value = 0;
    notice.hidden = false;
    updateSetup("workshop");
  }

  [count, region].forEach((control) => {
    control.addEventListener("change", () => {
      renderRoster();
      updateSetup("participants");
    });
  });
  [objective, timeLimit, dependencies].forEach((control) => {
    control.addEventListener("change", () => updateSetup("workshop"));
  });
  [ageMin, ageMax].forEach((control) => {
    control.addEventListener("input", () => updateSetup("participants"));
  });
  goal.addEventListener("input", () => updateSetup("workshop"));
  runButton.addEventListener("click", runWorkshop);
  resetButton.addEventListener("click", resetWorkshop);
  find("back-to-workshop").addEventListener("click", backToWorkshop);
  notice.querySelectorAll("[data-vv-notice-dismiss]").forEach((button) => {
    button.addEventListener("click", () => {
      notice.hidden = true;
      (runButton.disabled ? resetButton : runButton).focus({ preventScroll: true });
    });
  });
  noticeAction.addEventListener("click", () => {
    if (resultsReady) {
      openResults();
      return;
    }
    const invalidAge = [ageMin, ageMax].find((control) => control.getAttribute("aria-invalid") === "true");
    const target = invalidAge ?? goal;
    target.focus();
    target.scrollIntoView({ block: "nearest" });
  });
  dialogClose.addEventListener("click", closeDetails);
  dialog.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    event.preventDefault();
    closeDetails();
  });

  resetWorkshop();
  workbench.hidden = false;

  function scalePreview() {
    const minWidth = parseFloat(getComputedStyle(frame).minInlineSize);
    const scale = Math.min(1, preview.getBoundingClientRect().width / minWidth);
    frame.style.setProperty("--vv-scale", scale);
    mobileNote.hidden = scale === 1;
  }

  scalePreview();
  new ResizeObserver(scalePreview).observe(preview);
})();
