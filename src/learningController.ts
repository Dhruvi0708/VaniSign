import {
  alphabetPage,
  concepts,
  dictionary,
  everydayWords,
  signs,
  weeklyWords,
} from "./lessonContent";

import type { FamilySync } from "./familyBackend";
import { localRetestRoute, type DigestiveRetest } from "./lessonDraft";
import {
  emptyLearningState,
  type FamilyRole,
  type LearningState,
  type LessonCheckpoint,
} from "./learningState";

interface LearningElements {
  "family-form": HTMLFormElement;
  "chapter-picker": HTMLFormElement;
  "parent-language": HTMLSelectElement;
  "note-language": HTMLSelectElement;
  "study-subject": HTMLSelectElement;
  "study-chapter": HTMLSelectElement;
  "study-concept": HTMLSelectElement;
  "digestion-player": HTMLVideoElement;
  mirror: HTMLVideoElement;
  "sign-dialog": HTMLDialogElement;
  secret: HTMLDetailsElement;
  camera: HTMLButtonElement;
  previous: HTMLButtonElement;
  "next-round": HTMLButtonElement;
  "concept-progress": HTMLProgressElement;
  "retest-preview": HTMLDetailsElement;
}

function byId<K extends string>(
  id: K,
): K extends keyof LearningElements ? LearningElements[K] : HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error("Missing learning element: " + id);
  return element as K extends keyof LearningElements
    ? LearningElements[K]
    : HTMLElement;
}

export function mountLearning(sync?: FamilySync, role?: FamilyRole, onPractice?: (ids: string[]) => void) {
  const listeners = new AbortController();

  function on<K extends keyof HTMLElementEventMap>(
    target: HTMLElement | Window,
    event: K,
    handler: (event: HTMLElementEventMap[K]) => void,
  ) {
    target.addEventListener(event, handler as EventListener, {
      signal: listeners.signal,
    });
  }

  const key = "vanisign-digestion-v1";
  function load(): Partial<LearningState> {
    try {
      return JSON.parse(localStorage.getItem(key) ?? "null") ?? {};
    } catch {
      return {};
    }
  }
  const state = sync
    ? structuredClone(sync.initial)
    : { ...emptyLearningState(), ...load() };
  function save() {
    if (sync) {
      sync.save(state);
      return true;
    }
    try {
      localStorage.setItem(key, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  }
  function button(
    text: string | number,
    handler: () => void,
    className = "button outline",
  ) {
    const element = document.createElement("button");
    element.type = "button";
    element.className = className;
    element.textContent = String(text);
    on(element, "click", handler);
    return element;
  }
  function artwork(symbol: string, viewBox = "0 0 240 300") {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    svg.setAttribute("viewBox", viewBox);
    svg.setAttribute("aria-hidden", "true");
    use.setAttribute("href", "#" + symbol);
    svg.append(use);
    return svg;
  }
  function drawMap(
    container: HTMLElement,
    onPick: (index: number) => void,
    labels: boolean,
  ) {
    container.replaceChildren(artwork("digestive-art"));
    for (const [index, concept] of concepts.entries()) {
      const pin = button(
        labels ? index + 1 : "•",
        () => onPick(index),
        "map-pin",
      );
      pin.setAttribute("aria-label", concept.title);
      pin.style.left = (concept.x / 240) * 100 + "%";
      pin.style.top = (concept.y / 300) * 100 + "%";
      container.append(pin);
    }
  }
  const familyForm = byId("family-form");
  let afterSetup = role === "parent" ? "dashboard" : "chapters";
  let focusedConcept: number | null = null;
  const resumeButton = byId("continue-lesson");
  const resumeDetail = byId("continue-lesson-detail");
  function renderResume() {
    const checkpoint = state.checkpoint;
    const hasLesson =
      role === "child" && !!checkpoint && checkpoint.stage !== "done";
    resumeButton.hidden = !hasLesson;
    resumeDetail.hidden = !hasLesson;
    byId("child-choose-lesson").className = hasLesson
      ? "button outline"
      : "button primary";
    if (!hasLesson || !checkpoint) return;
    const stage =
      checkpoint.stage === "watch"
        ? "Watch the video"
        : checkpoint.stage === "learn"
          ? `Explore · ${concepts[checkpoint.position].title}`
          : checkpoint.retry
            ? "Picture quiz · Try again"
            : "Picture quiz";
    resumeDetail.textContent = `Human digestive system · ${stage}`;
  }
  function rememberLesson(
    stage: LessonCheckpoint["stage"],
    position: number,
    retry = false,
  ) {
    if (role !== "child") return;
    const saved = state.checkpoint;
    if (
      saved?.stage === stage &&
      saved.position === position &&
      saved.focus === focusedConcept &&
      saved.retry === retry
    )
      return;
    state.checkpoint = {
      stage,
      position,
      focus: focusedConcept,
      retry,
      updatedAt: Math.max(Date.now(), (saved?.updatedAt ?? 0) + 1),
    };
    save();
    renderResume();
  }
  const hasFamily = () =>
    ["learner", "parent", "grade", "learnerLevel", "parentLevel"].every(
      (field) => state.family[field]?.trim(),
    );
  for (const field of ["learner", "parent"]) {
    const input = familyForm.elements.namedItem(field) as
      | HTMLInputElement
      | HTMLSelectElement
      | null;
    if (input) on(input, "input", () => input.setCustomValidity(""));
  }
  for (const [field, value] of Object.entries(state.family)) {
    const input = familyForm.elements.namedItem(field) as
      | HTMLInputElement
      | HTMLSelectElement
      | null;
    if (input && value !== undefined) input.value = value;
  }
  const language = byId("parent-language");
  const formLanguage = byId("note-language");
  language.value = formLanguage.value;
  on(familyForm, "submit", (event) => {
    event.preventDefault();
    const family = Object.fromEntries(new FormData(familyForm)) as Record<
      string,
      string
    >;
    for (const field of ["learner", "parent"]) {
      family[field] = family[field].trim();
      if (!family[field]) {
        const input = familyForm.elements.namedItem(field) as
          | HTMLInputElement
          | HTMLSelectElement
          | null;
        if (!input) return;
        input.setCustomValidity("Enter a name to continue.");
        input.reportValidity();
        return;
      }
    }
    state.family = family;
    language.value = state.family.language ?? "en";
    const saved = save();
    byId("family-status").textContent = sync
      ? "Family profile updated. Check sync status above."
      : saved
        ? "Family profile saved on this device."
        : "Family profile updated for this visit.";
    renderNotes();
    renderProgress();
    location.hash = afterSetup;
    afterSetup = "chapters";
  });
  on(language, "change", () => {
    state.family.language = language.value;
    formLanguage.value = language.value;
    save();
    renderNotes();
  });
  let step = 0;
  let animationTimer: number | undefined;
  const conceptWords = byId("concept-words");
  const lessonDiagram = byId("lesson-diagram");
  const followFood = byId("follow-food");
  const foodToken = document.createElement("span");
  foodToken.className = "food-token";
  foodToken.setAttribute("aria-hidden", "true");
  function showStep(index: number) {
    step = index;
    const concept = concepts[index];
    byId("lesson-step").textContent =
      `Concept ${index + 1} of ${concepts.length}`;
    byId("lesson-title").textContent = concept.title;
    byId("lesson-copy").textContent = concept.text;
    conceptWords.replaceChildren(
      ...concept.words.map((word) =>
        button(word + " ↗", () => openSign(word), "word-chip"),
      ),
    );
    [...lessonDiagram.querySelectorAll(".map-pin")].forEach((pin, i) =>
      pin.setAttribute("aria-pressed", String(i === index)),
    );
    byId("previous").disabled = index === 0 || focusedConcept !== null;
    byId("next").textContent =
      focusedConcept !== null || index === concepts.length - 1
        ? "Start picture quiz"
        : "Next concept";
    if (!byId("learn").hidden && !state.concepts[concept.id]) {
      state.concepts[concept.id] = "learning";
      save();
      renderProgress();
    }
    if (!byId("learn").hidden) rememberLesson("learn", index);
  }
  function stopFood() {
    clearInterval(animationTimer);
    animationTimer = undefined;
    followFood.textContent = "▶ Follow the food";
    lessonDiagram.classList.remove("following");
  }
  function visitStep(index: number) {
    stopFood();
    byId("food-status").textContent = "";
    showStep(index);
  }
  drawMap(lessonDiagram, visitStep, true);
  lessonDiagram.append(foodToken);
  on(byId("previous"), "click", () => {
    visitStep(step - 1);
    if (!step) byId("next").focus();
  });
  on(byId("next"), "click", () => {
    if (focusedConcept === null && step < concepts.length - 1)
      visitStep(step + 1);
    else location.hash = "quiz";
  });
  on(followFood, "click", () => {
    if (animationTimer) {
      stopFood();
      byId("food-status").textContent = "Food journey paused.";
      return;
    }
    let index = 0;
    const advance = () => {
      showStep(index);
      foodToken.style.left = (concepts[index].x / 240) * 100 + "%";
      foodToken.style.top = (concepts[index].y / 300) * 100 + "%";
      byId("food-status").textContent = concepts[index].text;
    };
    advance();
    lessonDiagram.classList.add("following");
    followFood.textContent = "Pause food journey";
    animationTimer = window.setInterval(() => {
      index += 1;
      if (index === concepts.length) {
        stopFood();
        byId("food-status").textContent =
          "Food journey complete. Try the picture quiz.";
        return;
      }
      advance();
    }, 2000);
  });
  let question = 0;
  let retry = false;
  let answerLocked = false;
  const finalQuestion = () =>
    focusedConcept !== null || question === concepts.length - 1;
  const quizResult = byId("quiz-result");
  const quizNext = byId("quiz-next");
  const reteach = byId("reteach");
  const quizOptions = byId("quiz-options");
  const retestPreview = byId("retest-preview");
  const retestStatus = byId("retest-status");
  const retestDraft = byId("retest-draft");
  const localRetests = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  let pendingRetest: AbortController | undefined;
  let reviewedDraft: DigestiveRetest | undefined;

  function clearRetestPreview() {
    pendingRetest?.abort();
    pendingRetest = undefined;
    reviewedDraft = undefined;
    retestPreview.open = false;
    retestPreview.hidden = true;
    retestDraft.hidden = true;
  }

  async function previewRetest(index: number) {
    if (!localRetests) return;
    clearRetestPreview();
    const job = new AbortController();
    pendingRetest = job;
    const concept = concepts[question];
    retestPreview.hidden = false;
    retestStatus.textContent = "Preparing a local Qwen draft. The curated retest is ready now.";
    try {
      const response = await fetch(localRetestRoute, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        redirect: "error",
        body: JSON.stringify({ conceptId: concept.id, selectedId: concepts[index].id }),
        signal: AbortSignal.any([job.signal, AbortSignal.timeout(31_000)]),
      });
      if (!response.ok) throw new Error("Retest unavailable");
      const draft: DigestiveRetest = await response.json();
      if (job.signal.aborted) return;
      if (draft.answerId !== concept.id || draft.sourceQuote !== concept.text
        || typeof draft.explanation !== "string" || typeof draft.question !== "string") {
        throw new Error("Invalid retest");
      }
      byId("draft-explanation").textContent = draft.explanation;
      byId("draft-question").textContent = draft.question;
      byId("draft-answer").textContent = concept.title;
      byId("draft-source").textContent = draft.sourceQuote;
      reviewedDraft = draft;
      retestDraft.hidden = false;
      retestStatus.textContent = "Unreviewed Qwen draft. An adult can compare it with the chapter sentence before using it.";
    } catch {
      if (!job.signal.aborted) retestStatus.textContent = "The AI draft is unavailable. Use the curated retest above.";
    } finally {
      if (pendingRetest === job) pendingRetest = undefined;
    }
  }

  function showQuestion(approved?: DigestiveRetest) {
    clearRetestPreview();
    const concept = concepts[question];
    answerLocked = false;
    const position =
      focusedConcept === null
        ? `${question + 1} of ${concepts.length}`
        : "1 of 1";
    byId("quiz-count").textContent =
      `${retry ? "Retest" : "Picture quiz"} · Question ${position}`;
    byId("quiz-prompt").textContent = retry ? approved?.question ?? concept.retry : concept.quiz;
    const explanation = byId("approved-reteach");
    explanation.textContent = approved?.explanation ?? "";
    explanation.hidden = !approved;
    quizResult.textContent = "";
    reteach.hidden = true;
    quizNext.hidden = true;
    byId("quiz-finished").hidden = true;
    const first = (question * 2 + (retry ? 2 : 0)) % concepts.length;
    const options = [first, (first + 1) % 5, (first + 2) % 5];
    if (!options.includes(question)) options[1] = question;
    quizOptions.replaceChildren(
      ...options.map((index) => {
        const option = concepts[index];
        const choice = button(
          option.title,
          () => answer(index, choice),
          "picture-choice",
        );
        choice.prepend(artwork(option.id, option.crop));
        return choice;
      }),
    );
  }
  function answer(index: number, choice: HTMLButtonElement) {
    if (answerLocked) return;
    answerLocked = true;
    choice.classList.add("chosen");
    const concept = concepts[question];
    const correct = index === question;
    for (const option of quizOptions.children)
      option.setAttribute("aria-disabled", "true");
    state.concepts[concept.id] = correct ? "understood" : "needs practice";
    rememberLesson(
      "quiz",
      correct && !finalQuestion() ? question + 1 : question,
      !correct,
    );
    save();
    renderProgress();
    if (correct) {
      quizResult.textContent = "Correct! " + concept.text;
      quizNext.textContent = finalQuestion() ? "Finish quiz" : "Next question";
      quizNext.hidden = false;
      return;
    }
    quizResult.textContent = `${concepts[index].title} has a different job. Let’s look at ${concept.title.toLowerCase()} again.`;
    byId("reteach-copy").textContent = concept.reteach;
    byId("reteach-picture").replaceChildren(artwork(concept.id, concept.crop));
    reteach.hidden = false;
    void previewRetest(index);
  }
  function startRetest(approved?: DigestiveRetest) {
    retry = true;
    showQuestion(approved);
    rememberLesson("quiz", question, retry);
    byId("quiz-prompt").focus();
  }
  on(byId("retest"), "click", () => startRetest());
  on(byId("approve-retest"), "click", () => {
    if (reviewedDraft) startRetest(reviewedDraft);
  });
  on(quizNext, "click", () => {
    const completed = finalQuestion() && quizNext.textContent === "Finish quiz";
    if (completed) {
      rememberLesson("done", question);
      quizOptions.replaceChildren();
      byId("quiz-prompt").textContent = "You finished the picture quiz!";
      quizResult.textContent =
        "Your progress is available in the parent dashboard.";
      quizNext.textContent = "Play again";
      byId("quiz-finished").hidden = false;
    } else {
      question = focusedConcept ?? (question + 1) % concepts.length;
      retry = false;
      showQuestion();
      rememberLesson("quiz", question);
    }
    byId("quiz-prompt").focus();
  });
  function renderNotes() {
    const hindi = language.value === "hi";
    const panel = byId("parent-notes");
    panel.lang = hindi ? "hi" : "en";
    panel.replaceChildren(
      ...concepts.map((concept) => {
        const note = document.createElement("p");
        note.textContent = hindi ? concept.hi : concept.text;
        return note;
      }),
    );
  }
  function renderPractice() {
    const rows = weeklyWords.map((word) => {
      const row = document.createElement("li");
      const label = document.createElement("span");
      const hi = document.createElement("small");
      hi.lang = "hi";
      hi.textContent = signs[word][0];
      label.append(word, hi);
      row.append(
        label,
        button(
          state.practised.includes(word) ? "Practised ✓" : "Open sign",
          () => openSign(word),
        ),
      );
      return row;
    });
    byId("signs").replaceChildren(...rows);
    byId("progress").textContent =
      `${weeklyWords.filter((word) => state.practised.includes(word)).length} of ${weeklyWords.length} weekly signs practised`;
  }
  function renderProgress() {
    const count = concepts.filter(
      ({ id }) => state.concepts[id] === "understood",
    ).length;
    const learner = state.family.learner || "Aarav";
    byId("child-welcome").textContent = "Ready to learn, " + learner + "?";
    byId("child-progress").textContent =
      `${count} of ${concepts.length} concepts understood`;
    byId("dashboard-summary").textContent =
      `${learner} understood ${count} of ${concepts.length} concepts · ${state.sessions} shared activities completed`;
    byId("concept-progress").value = count;
    byId("concept-status").replaceChildren(
      ...concepts.map(({ id, title }) => {
        const row = document.createElement("li");
        const label = document.createElement("span");
        const status = document.createElement("span");
        label.textContent = title;
        status.className = "status-pill";
        status.textContent = state.concepts[id] ?? "new";
        row.append(label, status);
        return row;
      }),
    );
    const practice = concepts.filter(
      ({ id }) => state.concepts[id] === "needs practice",
    );
    const weak = practice[0];
    onPractice?.(practice.map(({ id }) => id));
    byId("home-suggestion").textContent = weak
      ? `Practise ${weak.title.toLowerCase()} together. Start with ${weak.words.slice(0, 2).join(" and ").toLowerCase()}.`
      : "Try the picture quiz to see which concepts are ready for more practice.";
  }
  const dialog = byId("sign-dialog");
  const camera = byId("camera");
  const mirror = byId("mirror");
  let activeWord = "";
  let stream: MediaStream | undefined;
  let cameraRequest = 0;
  function stopCamera() {
    cameraRequest += 1;
    stream?.getTracks().forEach((track) => track.stop());
    stream = undefined;
    mirror.srcObject = null;
    mirror.hidden = true;
    camera.disabled = false;
    camera.textContent = "Start camera";
  }
  function openSign(word: string) {
    activeWord = word;
    const [hindi, meaning, source] = signs[word];
    byId("sign-title").textContent = word + " · " + hindi;
    byId("sign-meaning").textContent = meaning;
    const body = byId("sign-source");
    const title = document.createElement("h3");
    const note = document.createElement("p");
    const link = document.createElement("a");
    title.textContent = source ? "ISLRTC dictionary" : "No verified sign yet";
    note.textContent = source
      ? source.length > 1
        ? "Open the official entry to play the sign video."
        : `Find “${word}” in the official dictionary to watch its sign video.`
      : "If you know ISL fingerspelling, spell the word letter by letter. This is different from a sign for the concept.";
    link.href =
      source && source.length > 1
        ? source
        : source
          ? dictionary + "listpage.php?type=" + source
          : alphabetPage;
    link.target = "_blank";
    link.rel = "noopener";
    link.className = "button outline";
    link.textContent = source
      ? "Open ISLRTC ↗"
      : "Explore the ISL dictionary ↗";
    body.replaceChildren(title, note, link);
    byId("toggle-practice").textContent = state.practised.includes(word)
      ? "Undo practice tick"
      : "Mark as practised";
    byId("toggle-practice").hidden = !source || role === "child";
    byId("camera-status").textContent = "";
    dialog.showModal();
  }
  on(byId("toggle-practice"), "click", () => {
    if (role === "child") return;
    if (state.practised.includes(activeWord))
      state.practised = state.practised.filter((word) => word !== activeWord);
    else state.practised.push(activeWord);
    save();
    renderPractice();
    dialog.close();
  });
  on(byId("close-sign"), "click", () => dialog.close());
  on(dialog, "close", stopCamera);
  window.addEventListener("pagehide", stopCamera, { signal: listeners.signal });
  on(camera, "click", async () => {
    const status = byId("camera-status");
    if (stream) {
      stopCamera();
      status.textContent = "Camera stopped.";
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      status.textContent =
        "Camera access is unavailable here. Open VaniSign over HTTPS or localhost to use the mirror.";
      return;
    }
    const request = ++cameraRequest;
    camera.disabled = true;
    status.textContent = "Waiting for camera permission.";
    try {
      const candidate = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      if (!dialog.open || request !== cameraRequest) {
        candidate.getTracks().forEach((track) => track.stop());
        return;
      }
      stream = candidate;
      mirror.srcObject = stream;
      mirror.hidden = false;
      camera.textContent = "Stop camera";
      status.textContent = "Camera is on.";
    } catch {
      if (request === cameraRequest)
        status.textContent =
          "Camera could not start. Check browser permissions or try another camera.";
    } finally {
      if (request === cameraRequest) camera.disabled = false;
    }
  });
  const gameDiagram = byId("game-diagram");
  const secret = byId("secret");
  const gameResult = byId("game-result");
  const gameOrder = [2, 0, 3, 1, 4];
  let round = 0;
  let gameScore = 0;
  let solved = false;
  let parentSigns = true;
  function showRound() {
    solved = false;
    secret.open = false;
    byId("reveal-label").textContent = parentSigns
      ? "Reveal the word for the parent"
      : "Reveal the word for the learner";
    byId("secret-word").textContent = concepts[gameOrder[round]].title;
    byId("game-instructions").textContent = parentSigns
      ? "Parent, reveal the word and sign it. Learner, tap the matching part of the diagram."
      : "Learner, reveal the word and sign it. Parent, tap the matching part of the diagram.";
    gameResult.textContent = `Round ${round + 1} of ${gameOrder.length} · ${gameScore} matched`;
    byId("next-round").textContent = "Next round";
    byId("next-round").disabled = true;
    for (const pin of gameDiagram.querySelectorAll(".map-pin"))
      pin.setAttribute("aria-pressed", "false");
  }
  drawMap(
    gameDiagram,
    (index) => {
      if (solved) return;
      if (index !== gameOrder[round]) {
        gameResult.textContent =
          "Try again. Ask to see the sign one more time.";
        return;
      }
      solved = true;
      gameScore += 1;
      gameDiagram
        .querySelectorAll(".map-pin")
        [index].setAttribute("aria-pressed", "true");
      const complete = round === gameOrder.length - 1;
      if (complete) {
        state.sessions += 1;
        save();
        renderProgress();
      }
      gameResult.textContent = complete
        ? `Activity complete! You matched ${gameScore} parts together.`
        : `Correct! You found the ${concepts[index].title.toLowerCase()}.`;
      byId("next-round").textContent = complete ? "Play again" : "Next round";
      byId("next-round").disabled = false;
    },
    false,
  );
  on(byId("next-round"), "click", () => {
    round = (round + 1) % gameOrder.length;
    if (!round) gameScore = 0;
    showRound();
    secret.querySelector("summary")?.focus();
  });
  on(byId("swap-roles"), "click", () => {
    parentSigns = !parentSigns;
    if (solved) {
      byId("reveal-label").textContent = parentSigns
        ? "Reveal the word for the parent"
        : "Reveal the word for the learner";
      byId("game-instructions").textContent =
        "Roles swapped. Select the next round to continue.";
      secret.open = false;
    } else showRound();
  });
  byId("everyday-signs").replaceChildren(
    ...everydayWords.map((word) =>
      button(word, () => openSign(word), "word-chip"),
    ),
  );
  showStep(0);
  showQuestion();
  renderNotes();
  renderPractice();
  renderProgress();
  showRound();
  renderResume();
  const screens = [
    ...document.querySelectorAll<HTMLElement>(".workspaces > section"),
  ];
  const screenLinks = [
    ...document.querySelectorAll<HTMLAnchorElement>(".screen-nav a"),
  ];
  const lessonScreens = ["chapters", "watch", "learn", "quiz"];
  const player = byId("digestion-player");
  const watchScreen = byId("watch");
  const videoStatus = byId("video-status");
  let videoResumeAt = 0;
  function captureVideo(force = false) {
    if (!watchScreen.isConnected || watchScreen.hidden || player.readyState < 1)
      return;
    const position = Math.floor(player.currentTime);
    if (force || Math.abs(position - (state.checkpoint?.position ?? 0)) >= 10) {
      rememberLesson("watch", position);
    }
  }
  on(player, "loadedmetadata", () => {
    if (videoResumeAt > 0)
      player.currentTime = Math.min(videoResumeAt, player.duration);
    videoResumeAt = 0;
  });
  on(player, "timeupdate", () => captureVideo());
  on(player, "pause", () => captureVideo(true));
  on(player, "seeked", () => captureVideo(true));
  on(byId("learning-sign-out"), "click", () => captureVideo(true));
  window.addEventListener("pagehide", () => captureVideo(true), {
    signal: listeners.signal,
  });
  on(player, "error", () => {
    if (player.hasAttribute("src")) videoStatus.hidden = false;
  });
  const picker = byId("chapter-picker");
  const subject = byId("study-subject");
  const chapter = byId("study-chapter");
  const conceptSelect = byId("study-concept");
  const startLesson = picker.querySelector("button")!;
  function updateConceptOptions() {
    conceptSelect.disabled = !chapter.value;
    conceptSelect.replaceChildren(
      new Option(
        chapter.value ? "Choose a concept" : "Choose a chapter first",
        "",
      ),
    );
    if (chapter.value) {
      conceptSelect.append(
        new Option("Whole chapter · All five concepts", "all"),
      );
      concepts.forEach((concept) =>
        conceptSelect.append(new Option(concept.title, concept.id)),
      );
    }
    startLesson.disabled = true;
  }
  on(subject, "change", () => {
    chapter.disabled = !subject.value;
    chapter.replaceChildren(
      new Option(
        subject.value ? "Choose a chapter" : "Choose a subject first",
        "",
      ),
    );
    if (subject.value === "science")
      chapter.append(new Option("Human digestive system", "digestion"));
    updateConceptOptions();
  });
  on(chapter, "change", updateConceptOptions);
  on(conceptSelect, "change", () => {
    startLesson.disabled = !conceptSelect.value;
  });
  function prepareLesson(focus: number | null, checkpoint?: LessonCheckpoint) {
    focusedConcept = focus;
    question =
      checkpoint?.stage === "quiz" ? checkpoint.position : (focus ?? 0);
    retry = checkpoint?.stage === "quiz" && checkpoint.retry;
    videoResumeAt = checkpoint?.stage === "watch" ? checkpoint.position : 0;
    showQuestion();
    visitStep(
      checkpoint?.stage === "learn" ? checkpoint.position : (focus ?? 0),
    );
    const topic =
      focusedConcept === null
        ? null
        : concepts[focusedConcept].title.toLowerCase();
    byId("video-focus").textContent = topic
      ? `This video introduces the whole digestive system. Watch for the ${topic}, then explore it in the diagram.`
      : "Look for what happens to food after you swallow it.";
    byId("explore-instructions").textContent = topic
      ? `You chose the ${topic}. Explore what it does, then take a picture quiz on this concept.`
      : "Tap a body part or follow one bite of food through the body. After the last concept, start the picture quiz.";
    byId("quiz-instructions").textContent = topic
      ? `Choose the picture that answers the question about the ${topic}.`
      : "Choose the picture that answers each question.";
  }
  on(picker, "submit", (event) => {
    event.preventDefault();
    const index = concepts.findIndex(
      (concept) => concept.id === conceptSelect.value,
    );
    prepareLesson(index === -1 ? null : index);
    rememberLesson("watch", 0);
    location.hash = "watch";
  });
  on(resumeButton, "click", () => {
    const checkpoint = state.checkpoint;
    if (!checkpoint || checkpoint.stage === "done") return;
    prepareLesson(checkpoint.focus, checkpoint);
    location.hash = checkpoint.stage;
  });
  on(document.querySelector<HTMLElement>(".skip")!, "click", (event) => {
    event.preventDefault();
    byId("main").focus();
  });
  function showScreen(moveFocus = false) {
    const requested = location.hash.slice(1);
    const defaultScreen =
      role === "child"
        ? "child-home"
        : role === "parent"
          ? "dashboard"
          : "chapters";
    const childBlocked =
      role === "child" && ["setup", "parents", "dashboard"].includes(requested);
    if (childBlocked) {
      location.replace("#" + defaultScreen);
      return;
    }
    const destination =
      screens.find((section) => section.id === requested) ??
      byId(defaultScreen);
    if (!hasFamily() && !["setup", "about", "lesson-studio"].includes(destination.id)) {
      afterSetup = ["watch", "learn", "quiz"].includes(destination.id)
        ? "chapters"
        : destination.id;
      location.replace("#setup");
      return;
    }
    const screen = destination;
    if (screen.id !== "quiz") clearRetestPreview();
    if (screen.id !== "watch") captureVideo(true);
    for (const section of screens) section.hidden = section !== screen;
    for (const link of screenLinks) {
      if (link.hash === "#" + screen.id)
        link.setAttribute("aria-current", "page");
      else if (link.hash === "#chapters" && lessonScreens.includes(screen.id))
        link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
    if (screen.id === "watch") {
      if (!player.hasAttribute("src")) {
        videoStatus.hidden = true;
        rememberLesson("watch", videoResumeAt);
        player.src = player.dataset.src!;
      }
    } else if (player.hasAttribute("src")) {
      player.pause();
      player.removeAttribute("src");
      player.load();
    }
    if (screen.id === "chapters") {
      const { learner, grade, learnerLevel } = state.family;
      byId("learner-context").textContent =
        `${learner} · Class ${grade} · ISL: ${learnerLevel}`;
    }
    if (screen.id === "learn") showStep(step);
    if (screen.id === "quiz" && !answerLocked)
      rememberLesson("quiz", question, retry);
    const heading = byId(screen.getAttribute("aria-labelledby")!);
    document.title = heading.textContent + " · VaniSign";
    if (screen.id !== "learn") {
      stopFood();
      byId("food-status").textContent = "";
    }
    if (moveFocus) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", () => showScreen(true), {
    signal: listeners.signal,
  });
  if (
    role === "child" &&
    state.checkpoint?.stage === location.hash.slice(1) &&
    state.checkpoint.stage !== "done"
  ) {
    prepareLesson(state.checkpoint.focus, state.checkpoint);
  }
  showScreen();
  return () => {
    clearRetestPreview();
    listeners.abort();
    stopFood();
    stopCamera();
  };
}
