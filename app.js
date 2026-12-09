const dictionary = 'https://divyangjan.depwd.gov.in/islrtc/';
const concepts = [
  { id:'mouth', title:'Mouth', text:'Your teeth chew food, and saliva starts breaking it down.', hi:'दाँत भोजन चबाते हैं और लार उसे तोड़ना शुरू करती है।', words:['Mouth','Food','Incisor teeth','Saliva','Chew'], quiz:'Where does digestion begin?', retry:'Where do your teeth and saliva first work on food?', reteach:'Think of the first bite of an apple. Your teeth break it into pieces and saliva starts digestion before you swallow.', x:100, y:42, crop:'64 8 72 69' },
  { id:'pipe', title:'Food pipe', text:'The food pipe pushes swallowed food from your mouth to your stomach.', hi:'भोजन नली निगले हुए भोजन को मुँह से आमाशय तक पहुँचाती है।', words:['Food pipe','Swallow','Muscle'], quiz:'Which part carries swallowed food to the stomach?', retry:'Which tube connects the mouth and stomach?', reteach:'The food pipe works like a moving tunnel. Its muscles squeeze food down into the stomach.', x:105, y:89, crop:'74 59 61 67' },
  { id:'stomach', title:'Stomach', text:'Your stomach mixes food with digestive juices and sends it to the small intestine.', hi:'आमाशय भोजन को पाचक रसों के साथ मिलाकर छोटी आँत में भेजता है।', words:['Stomach','Digestion','Digestive juices','Enzyme'], quiz:'Which part churns food and mixes it with digestive juices before it reaches the small intestine?', retry:'Which pouch does food enter after the food pipe?', reteach:'Picture a soft pouch that squeezes and mixes food. The stomach is one stop on the journey. The food still moves into the small intestine afterward.', x:143, y:133, crop:'99 102 74 68' },
  { id:'small', title:'Small intestine', text:'Most nutrients pass from the small intestine into the blood.', hi:'अधिकांश पोषक तत्त्व छोटी आँत से रक्त में पहुँचते हैं।', words:['Small intestine','Absorb','Nutrients','Blood','Energy'], quiz:'Where do most nutrients enter the blood?', retry:'After the stomach, where does most nutrient absorption happen?', reteach:'Think of the small intestine as a doorway for nutrients. Nutrients move through its wall into the blood, which carries them around the body.', x:113, y:204, crop:'60 170 113 71' },
  { id:'large', title:'Large intestine', text:'The large intestine takes up some of the water left in the food waste.', hi:'बड़ी आँत भोजन के बचे हुए अपशिष्ट से कुछ पानी सोखती है।', words:['Large intestine','Water','Waste'], quiz:'Which part absorbs water from the remaining waste?', retry:'Which wider tube receives what is left after the small intestine?', reteach:'Picture a wet sponge being squeezed. The large intestine takes up some of the remaining water so the waste becomes more solid.', x:53, y:235, crop:'38 145 162 131' },
];
const signs = {
  'Mouth':['मुँह','Where chewing begins.','M'],
  'Food':['भोजन','What we eat.','F'],
  'Incisor teeth':['कृंतक दाँत','Front teeth that cut into food.','https://www.divyangjan.depwd.gov.in/islrtc/search.php?id=15396&search=Incisor+Teeth&type=list'],
  'Saliva':['लार','Liquid in your mouth that helps start digestion.'],
  'Chew':['चबाना','Break food up with your teeth.'],
  'Food pipe':['भोजन नली','The tube from the mouth to the stomach.'],
  'Swallow':['निगलना','Move food from your mouth into your food pipe.','S'],
  'Muscle':['मांसपेशी','Tissue that can tighten and relax.'],
  'Stomach':['आमाशय','The pouch that mixes food with digestive juices.','S'],
  'Digestion':['पाचन','Breaking food into substances the body can use.'],
  'Digestive juices':['पाचक रस','Liquids that help break food down.'],
  'Enzyme':['एंज़ाइम','A substance that helps change food during digestion.'],
  'Small intestine':['छोटी आँत','Where most nutrients are absorbed.'],
  'Absorb':['अवशोषित करना','Take a substance in.'],
  'Nutrients':['पोषक तत्त्व','Substances from food that your body uses.'],
  'Blood':['रक्त','Carries nutrients around your body.','B'],
  'Energy':['ऊर्जा','What your body gets from food to help it work.'],
  'Large intestine':['बड़ी आँत','Takes up water from food waste.'],
  'Water':['पानी','A liquid your body needs.','W'],
  'Waste':['अपशिष्ट','Material that the body cannot use.','W'],
  'Eat':['खाना','Take food into your body.','E'],
  'Sleep':['सोना','Rest with your eyes closed.','S'],
  'School':['स्कूल','A place to learn.','S'],
  'Happy':['खुश','Feeling glad.','H'],
  'Hurt':['दर्द','Feeling pain.','H'],
  'Help':['मदद','Give someone support.','H'],
};
const weeklyWords = ['Mouth','Food','Incisor teeth','Stomach','Small intestine','Blood','Water'];
const everydayWords = ['Eat','Sleep','School','Happy','Hurt','Help'];
const alphabetPage = 'https://islrtc.nic.in/isl-dictionary/';
const byId = (id) => document.getElementById(id);
const key = 'vanisign-digestion-v1';

function load() {
  try { return JSON.parse(localStorage.getItem(key)) ?? {}; }
  catch { return {}; }
}
const state = { family:{}, concepts:{}, practised:[], sessions:0, ...load() };
function save() {
  try { localStorage.setItem(key, JSON.stringify(state)); return true; }
  catch { return false; }
}

function button(text, handler, className = 'button outline') {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = className;
  element.textContent = text;
  element.addEventListener('click', handler);
  return element;
}

function artwork(symbol, viewBox = '0 0 240 300') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS(svg.namespaceURI, 'use');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('aria-hidden', 'true');
  use.setAttribute('href', '#' + symbol);
  svg.append(use);
  return svg;
}

function drawMap(container, onPick, labels) {
  container.append(artwork('digestive-art'));
  for (const [index, concept] of concepts.entries()) {
    const pin = button(labels ? index + 1 : '•', () => onPick(index), 'map-pin');
    pin.setAttribute('aria-label', concept.title);
    pin.style.left = (concept.x / 240 * 100) + '%';
    pin.style.top = (concept.y / 300 * 100) + '%';
    container.append(pin);
  }
}

const familyForm = byId('family-form');
let afterSetup = 'chapters';
let focusedConcept = null;
const hasFamily = () => ['learner', 'parent', 'grade', 'learnerLevel', 'parentLevel']
  .every((field) => state.family[field]?.trim());
for (const field of ['learner', 'parent']) {
  const input = familyForm.elements.namedItem(field);
  input.addEventListener('input', () => input.setCustomValidity(''));
}
for (const [field, value] of Object.entries(state.family)) {
  const input = familyForm.elements.namedItem(field);
  if (input) input.value = value;
}
const language = byId('parent-language');
language.value = familyForm.elements.language.value;

familyForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const family = Object.fromEntries(new FormData(familyForm));
  for (const field of ['learner', 'parent']) {
    family[field] = family[field].trim();
    if (!family[field]) {
      const input = familyForm.elements.namedItem(field);
      input.setCustomValidity('Enter a name to continue.');
      input.reportValidity();
      return;
    }
  }
  state.family = family;
  language.value = state.family.language;
  byId('family-status').textContent = save() ? 'Family profile saved on this device.' : 'Family profile updated for this visit.';
  renderNotes();
  renderProgress();
  location.hash = afterSetup;
  afterSetup = 'chapters';
});
byId('chapter-file').addEventListener('change', (event) => {
  const file = event.target.files[0];
  byId('chapter-status').textContent = file
    ? file.name + ' was selected. Custom chapter generation is unavailable in this demo. Your file stays on your device.'
    : '';
});
language.addEventListener('change', () => {
  state.family.language = language.value;
  familyForm.elements.language.value = language.value;
  save();
  renderNotes();
});

let step = 0;
let animationTimer;
const conceptWords = byId('concept-words');
const lessonDiagram = byId('lesson-diagram');
const followFood = byId('follow-food');
const foodToken = document.createElement('span');
foodToken.className = 'food-token';
foodToken.setAttribute('aria-hidden', 'true');
lessonDiagram.append(foodToken);

function showStep(index) {
  step = index;
  const concept = concepts[index];
  byId('lesson-step').textContent = `Concept ${index + 1} of ${concepts.length}`;
  byId('lesson-title').textContent = concept.title;
  byId('lesson-copy').textContent = concept.text;
  conceptWords.replaceChildren(...concept.words.map((word) => button(word + ' ↗', () => openSign(word), 'word-chip')));
  [...lessonDiagram.querySelectorAll('.map-pin')].forEach((pin, i) => pin.setAttribute('aria-pressed', String(i === index)));
  byId('previous').disabled = index === 0 || focusedConcept !== null;
  byId('next').textContent = focusedConcept !== null || index === concepts.length - 1 ? 'Start picture quiz' : 'Next concept';
  if (!byId('learn').hidden && !state.concepts[concept.id]) {
    state.concepts[concept.id] = 'learning';
    save();
    renderProgress();
  }
}

function stopFood() {
  clearInterval(animationTimer);
  animationTimer = undefined;
  followFood.textContent = '▶ Follow the food';
  lessonDiagram.classList.remove('following');
}

function visitStep(index) {
  stopFood();
  byId('food-status').textContent = '';
  showStep(index);
}

drawMap(lessonDiagram, visitStep, true);
byId('previous').addEventListener('click', () => {
  visitStep(step - 1);
  if (!step) byId('next').focus();
});
byId('next').addEventListener('click', () => {
  if (focusedConcept === null && step < concepts.length - 1) visitStep(step + 1);
  else location.hash = 'quiz';
});
followFood.addEventListener('click', () => {
  if (animationTimer) {
    stopFood();
    byId('food-status').textContent = 'Food journey paused.';
    return;
  }
  let index = 0;
  const advance = () => {
    showStep(index);
    foodToken.style.left = (concepts[index].x / 240 * 100) + '%';
    foodToken.style.top = (concepts[index].y / 300 * 100) + '%';
    byId('food-status').textContent = concepts[index].text;
  };
  advance();
  lessonDiagram.classList.add('following');
  followFood.textContent = 'Pause food journey';
  animationTimer = setInterval(() => {
    index += 1;
    if (index === concepts.length) {
      stopFood();
      byId('food-status').textContent = 'Food journey complete. Try the picture quiz.';
      return;
    }
    advance();
  }, 2000);
});

let question = 0;
let retry = false;
let answerLocked = false;
const finalQuestion = () => focusedConcept !== null || question === concepts.length - 1;
const quizResult = byId('quiz-result');
const quizNext = byId('quiz-next');
const reteach = byId('reteach');
const quizOptions = byId('quiz-options');

function showQuestion() {
  const concept = concepts[question];
  answerLocked = false;
  const position = focusedConcept === null ? `${question + 1} of ${concepts.length}` : '1 of 1';
  byId('quiz-count').textContent = `${retry ? 'Retest' : 'Picture quiz'} · Question ${position}`;
  byId('quiz-prompt').textContent = retry ? concept.retry : concept.quiz;
  quizResult.textContent = '';
  reteach.hidden = true;
  quizNext.hidden = true;
  byId('quiz-finished').hidden = true;
  const first = (question * 2 + (retry ? 2 : 0)) % concepts.length;
  const options = [first, (first + 1) % 5, (first + 2) % 5];
  if (!options.includes(question)) options[1] = question;
  quizOptions.replaceChildren(...options.map((index) => {
    const option = concepts[index];
    const choice = button(option.title, () => answer(index, choice), 'picture-choice');
    choice.prepend(artwork(option.id, option.crop));
    return choice;
  }));
}

function answer(index, choice) {
  if (answerLocked) return;
  answerLocked = true;
  choice.classList.add('chosen');
  const concept = concepts[question];
  const correct = index === question;
  for (const option of quizOptions.children) option.setAttribute('aria-disabled', 'true');
  state.concepts[concept.id] = correct ? 'understood' : 'needs practice';
  save();
  renderProgress();
  if (correct) {
    quizResult.textContent = 'Correct! ' + concept.text;
    quizNext.textContent = finalQuestion() ? 'Finish quiz' : 'Next question';
    quizNext.hidden = false;
    return;
  }
  quizResult.textContent = `${concepts[index].title} has a different job. Let’s look at ${concept.title.toLowerCase()} again.`;
  byId('reteach-copy').textContent = concept.reteach;
  byId('reteach-picture').replaceChildren(artwork(concept.id, concept.crop));
  reteach.hidden = false;
}
byId('retest').addEventListener('click', () => {
  retry = true;
  showQuestion();
  byId('quiz-prompt').focus();
});
quizNext.addEventListener('click', () => {
  const completed = finalQuestion() && quizNext.textContent === 'Finish quiz';
  if (completed) {
    quizOptions.replaceChildren();
    byId('quiz-prompt').textContent = 'You finished the picture quiz!';
    quizResult.textContent = 'Your progress is available in the parent dashboard.';
    quizNext.textContent = 'Play again';
    byId('quiz-finished').hidden = false;
  } else {
    question = focusedConcept ?? ((question + 1) % concepts.length);
    retry = false;
    showQuestion();
  }
  byId('quiz-prompt').focus();
});

function renderNotes() {
  const hindi = language.value === 'hi';
  const panel = byId('parent-notes');
  panel.lang = hindi ? 'hi' : 'en';
  panel.replaceChildren(...concepts.map((concept) => {
    const note = document.createElement('p');
    note.textContent = hindi ? concept.hi : concept.text;
    return note;
  }));
}

function renderPractice() {
  const rows = weeklyWords.map((word) => {
    const row = document.createElement('li');
    const label = document.createElement('span');
    const hi = document.createElement('small');
    hi.lang = 'hi';
    hi.textContent = signs[word][0];
    label.append(word, hi);
    row.append(label, button(state.practised.includes(word) ? 'Practised ✓' : 'Open sign', () => openSign(word)));
    return row;
  });
  byId('signs').replaceChildren(...rows);
  byId('progress').textContent = `${weeklyWords.filter((word) => state.practised.includes(word)).length} of ${weeklyWords.length} weekly signs practised`;
}

function renderProgress() {
  const count = concepts.filter(({ id }) => state.concepts[id] === 'understood').length;
  const learner = state.family.learner || 'Aarav';
  byId('dashboard-summary').textContent = `${learner} understood ${count} of ${concepts.length} concepts · ${state.sessions} shared activities completed`;
  byId('concept-progress').value = count;
  byId('concept-status').replaceChildren(...concepts.map(({ id, title }) => {
    const row = document.createElement('li');
    const label = document.createElement('span');
    const status = document.createElement('span');
    label.textContent = title;
    status.className = 'status-pill';
    status.textContent = state.concepts[id] ?? 'new';
    row.append(label, status);
    return row;
  }));
  const weak = concepts.find(({ id }) => state.concepts[id] === 'needs practice');
  byId('home-suggestion').textContent = weak
    ? `Practise ${weak.title.toLowerCase()} together. Start with ${weak.words.slice(0, 2).join(' and ').toLowerCase()}.`
    : 'Try the picture quiz to see which concepts are ready for more practice.';
}

const dialog = byId('sign-dialog');
const camera = byId('camera');
const mirror = byId('mirror');
let activeWord;
let stream;
let cameraRequest = 0;

function stopCamera() {
  cameraRequest += 1;
  stream?.getTracks().forEach((track) => track.stop());
  stream = undefined;
  mirror.srcObject = null;
  mirror.hidden = true;
  camera.disabled = false;
  camera.textContent = 'Start camera';
}

function openSign(word) {
  activeWord = word;
  const [hindi, meaning, source] = signs[word];
  byId('sign-title').textContent = word + ' · ' + hindi;
  byId('sign-meaning').textContent = meaning;
  const body = byId('sign-source');
  const title = document.createElement('h3');
  const note = document.createElement('p');
  const link = document.createElement('a');
  title.textContent = source ? 'ISLRTC dictionary' : 'No verified sign yet';
  note.textContent = source
    ? (source.length > 1 ? 'Open the official entry to play the sign video.' : `Find “${word}” in the official dictionary to watch its sign video.`)
    : 'If you know ISL fingerspelling, spell the word letter by letter. This is different from a sign for the concept.';
  link.href = source?.length > 1 ? source : source ? dictionary + 'listpage.php?type=' + source : alphabetPage;
  link.target = '_blank';
  link.rel = 'noopener';
  link.className = 'button outline';
  link.textContent = source ? 'Open ISLRTC ↗' : 'Explore the ISL dictionary ↗';
  body.replaceChildren(title, note, link);
  byId('toggle-practice').textContent = state.practised.includes(word) ? 'Undo practice tick' : 'Mark as practised';
  byId('toggle-practice').hidden = !source;
  byId('camera-status').textContent = '';
  dialog.showModal();
}
byId('toggle-practice').addEventListener('click', () => {
  if (state.practised.includes(activeWord)) state.practised = state.practised.filter((word) => word !== activeWord);
  else state.practised.push(activeWord);
  save();
  renderPractice();
  dialog.close();
});
byId('close-sign').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', stopCamera);
window.addEventListener('pagehide', stopCamera);
camera.addEventListener('click', async () => {
  const status = byId('camera-status');
  if (stream) {
    stopCamera();
    status.textContent = 'Camera stopped.';
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    status.textContent = 'Camera access is unavailable here. Open VaniSign over HTTPS or localhost to use the mirror.';
    return;
  }
  const request = ++cameraRequest;
  camera.disabled = true;
  status.textContent = 'Waiting for camera permission.';
  try {
    const candidate = await navigator.mediaDevices.getUserMedia({ video: { facingMode:'user' }, audio: false });
    if (!dialog.open || request !== cameraRequest) {
      candidate.getTracks().forEach((track) => track.stop());
      return;
    }
    stream = candidate;
    mirror.srcObject = stream;
    mirror.hidden = false;
    camera.textContent = 'Stop camera';
    status.textContent = 'Camera is on.';
  } catch {
    if (request === cameraRequest) status.textContent = 'Camera could not start. Check browser permissions or try another camera.';
  } finally {
    if (request === cameraRequest) camera.disabled = false;
  }
});

const gameDiagram = byId('game-diagram');
const secret = byId('secret');
const gameResult = byId('game-result');
const gameOrder = [2, 0, 3, 1, 4];
let round = 0;
let gameScore = 0;
let solved = false;
let parentSigns = true;

function showRound() {
  solved = false;
  secret.open = false;
  byId('reveal-label').textContent = parentSigns ? 'Reveal the word for the parent' : 'Reveal the word for the learner';
  byId('secret-word').textContent = concepts[gameOrder[round]].title;
  byId('game-instructions').textContent = parentSigns
    ? 'Parent, reveal the word and sign it. Learner, tap the matching part of the diagram.'
    : 'Learner, reveal the word and sign it. Parent, tap the matching part of the diagram.';
  gameResult.textContent = `Round ${round + 1} of ${gameOrder.length} · ${gameScore} matched`;
  byId('next-round').textContent = 'Next round';
  byId('next-round').disabled = true;
  for (const pin of gameDiagram.querySelectorAll('.map-pin')) pin.setAttribute('aria-pressed', 'false');
}

drawMap(gameDiagram, (index) => {
  if (solved) return;
  if (index !== gameOrder[round]) {
    gameResult.textContent = 'Try again. Ask to see the sign one more time.';
    return;
  }
  solved = true;
  gameScore += 1;
  gameDiagram.querySelectorAll('.map-pin')[index].setAttribute('aria-pressed', 'true');
  const complete = round === gameOrder.length - 1;
  if (complete) {
    state.sessions += 1;
    save();
    renderProgress();
  }
  gameResult.textContent = complete ? `Activity complete! You matched ${gameScore} parts together.` : `Correct! You found the ${concepts[index].title.toLowerCase()}.`;
  byId('next-round').textContent = complete ? 'Play again' : 'Next round';
  byId('next-round').disabled = false;
}, false);
byId('next-round').addEventListener('click', () => {
  round = (round + 1) % gameOrder.length;
  if (!round) gameScore = 0;
  showRound();
  secret.querySelector('summary').focus();
});
byId('swap-roles').addEventListener('click', () => {
  parentSigns = !parentSigns;
  if (solved) {
    byId('reveal-label').textContent = parentSigns ? 'Reveal the word for the parent' : 'Reveal the word for the learner';
    byId('game-instructions').textContent = 'Roles swapped. Select the next round to continue.';
    secret.open = false;
  } else showRound();
});

byId('everyday-signs').append(...everydayWords.map((word) => button(word, () => openSign(word), 'word-chip')));
showStep(0);
showQuestion();
renderNotes();
renderPractice();
renderProgress();
showRound();



const screens = [...document.querySelectorAll('.workspaces > section')];
const screenLinks = [...document.querySelectorAll('.screen-nav a')];
const lessonScreens = ['chapters', 'watch', 'learn', 'quiz'];
const player = byId('digestion-player');
const videoStatus = byId('video-status');
player.addEventListener('error', () => {
  if (player.hasAttribute('src')) videoStatus.hidden = false;
});
const picker = byId('chapter-picker');
const subject = byId('study-subject');
const chapter = byId('study-chapter');
const conceptSelect = byId('study-concept');
const startLesson = picker.querySelector('button');

function updateConceptOptions() {
  conceptSelect.disabled = !chapter.value;
  conceptSelect.replaceChildren(new Option(chapter.value ? 'Choose a concept' : 'Choose a chapter first', ''));
  if (chapter.value) {
    conceptSelect.append(new Option('Whole chapter · All five concepts', 'all'));
    concepts.forEach((concept) => conceptSelect.append(new Option(concept.title, concept.id)));
  }
  startLesson.disabled = true;
}

subject.addEventListener('change', () => {
  chapter.disabled = !subject.value;
  chapter.replaceChildren(new Option(subject.value ? 'Choose a chapter' : 'Choose a subject first', ''));
  if (subject.value === 'science') chapter.append(new Option('Human digestive system', 'digestion'));
  updateConceptOptions();
});
chapter.addEventListener('change', updateConceptOptions);
conceptSelect.addEventListener('change', () => {
  startLesson.disabled = !conceptSelect.value;
});
picker.addEventListener('submit', (event) => {
  event.preventDefault();
  const index = concepts.findIndex((concept) => concept.id === conceptSelect.value);
  focusedConcept = index === -1 ? null : index;
  question = focusedConcept ?? 0;
  retry = false;
  showQuestion();
  visitStep(question);
  const topic = focusedConcept === null ? null : concepts[focusedConcept].title.toLowerCase();
  byId('video-focus').textContent = topic
    ? `This video introduces the whole digestive system. Watch for the ${topic}, then explore it in the diagram.`
    : 'Look for what happens to food after you swallow it.';
  byId('explore-instructions').textContent = topic
    ? `You chose the ${topic}. Explore what it does, then take a picture quiz on this concept.`
    : 'Tap a body part or follow one bite of food through the body. After the last concept, start the picture quiz.';
  byId('quiz-instructions').textContent = topic ? `Choose the picture that answers the question about the ${topic}.` : 'Choose the picture that answers each question.';
  location.hash = 'watch';
});

document.querySelector('.skip').addEventListener('click', (event) => {
  event.preventDefault();
  byId('main').focus();
});
function showScreen(moveFocus = false) {
  const requested = location.hash.slice(1);
  const destination = screens.find((section) => section.id === requested) ?? byId('chapters');
  if (!hasFamily() && !['setup', 'about'].includes(destination.id)) {
    afterSetup = ['watch', 'learn', 'quiz'].includes(destination.id) ? 'chapters' : destination.id;
    location.replace('#setup');
    return;
  }
  const screen = destination;
  for (const section of screens) section.hidden = section !== screen;
  for (const link of screenLinks) {
    if (link.hash === '#' + screen.id) link.setAttribute('aria-current', 'page');
    else if (link.hash === '#chapters' && lessonScreens.includes(screen.id)) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  if (screen.id === 'watch') {
    if (!player.hasAttribute('src')) {
      videoStatus.hidden = true;
      player.src = player.dataset.src;
    }
  } else if (player.hasAttribute('src')) {
    player.pause();
    player.removeAttribute('src');
    player.load();
  }
  if (screen.id === 'chapters') {
    const { learner, grade, learnerLevel } = state.family;
    byId('learner-context').textContent = `${learner} · Class ${grade} · ISL: ${learnerLevel}`;
  }
  if (screen.id === 'learn') showStep(step);
  const heading = byId(screen.getAttribute('aria-labelledby'));
  document.title = heading.textContent + ' · VaniSign';
  if (screen.id !== 'learn') {
    stopFood();
    byId('food-status').textContent = '';
  }
  if (moveFocus) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', () => showScreen(true));
showScreen();
