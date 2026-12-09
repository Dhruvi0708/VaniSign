// Builds VaniSign idea-proposal deck in the ACM-W India NariYukti template style (5 slides).
const pptxgen = require("pptxgenjs");
const path = require("path");

const TPL = path.join(__dirname, "assets");
const ISL_IMG = path.join(__dirname, "assets", "isl-lesson.jpg");
const UI_IMG = path.join(__dirname, "edu-front-page.png");

const NAVY = "0D2B6B", CYAN = "0EA5DA", CARD = "E8F6FC", BORDER = "CDEBF7",
  INK = "1F2937", MUTED = "4B5B73", BLUE = "1D6FE0", WHITE = "FFFFFF",
  CORAL = "F2643D", TEAL = "0F9D8A", PILL = "E3F3FB", HL = "0B5FC4";
const HEAD = "Cambria", BODY = "Calibri";

const pres = new pptxgen();
pres.layout = "LAYOUT_16x9"; // 10 x 5.625 in
pres.title = "VaniSign - Learning Together in Indian Sign Language";
pres.author = "VaniSign team";

const shadow = () => ({ type: "outer", color: "8FBFD8", blur: 6, offset: 1.5, angle: 90, opacity: 0.25 });

// "**bold**" segments become highlighted runs
function runs(str, hl = HL) {
  return str.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map(p =>
    p.startsWith("**") ? { text: p.slice(2, -2), options: { bold: true, color: hl } } : { text: p, options: {} });
}
function bullets(slide, items, x, y, w, h, size = 10.5, opts = {}) {
  const arr = [];
  items.forEach((it, i) => {
    const r = runs(it, opts.hl);
    r[0].options = { ...r[0].options, bullet: { indent: size + 1 } };
    if (i < items.length - 1) r[r.length - 1].options = { ...r[r.length - 1].options, breakLine: true };
    arr.push(...r);
  });
  slide.addText(arr, { x, y, w, h, fontFace: BODY, fontSize: size, color: INK, margin: 0, valign: "top", paraSpaceAfter: opts.space ?? 3, isTextBox: true });
}
function card(slide, x, y, w, h, fill = WHITE) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: fill }, line: { color: BORDER, width: 1 }, shadow: shadow() });
}
function num(slide, n, x, y, d = 0.42, color = CYAN) {
  slide.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color }, line: { color } });
  slide.addText(String(n), { x, y, w: d, h: d, align: "center", valign: "middle", fontFace: BODY, fontSize: 13, bold: true, color: WHITE, margin: 0, isTextBox: true });
}
function frame(slide, title, words, page) {
  slide.background = { color: WHITE };
  slide.addText(title, { x: 0.41, y: 0.3, w: 7.2, h: 0.8, fontFace: HEAD, fontSize: 32, bold: true, color: NAVY, margin: 0, valign: "middle", isTextBox: true });
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 7.84, y: 0.46, w: 1.76, h: 0.42, rectRadius: 0.21, fill: { color: PILL }, line: { color: PILL } });
  slide.addText(words, { x: 7.84, y: 0.46, w: 1.76, h: 0.42, align: "center", valign: "middle", fontFace: BODY, fontSize: 11, bold: true, color: "0B7FB0", margin: 0, isTextBox: true });
  slide.addText("ACM-W India  ·  NariYukti 11th Edition  ·  Idea Proposal", { x: 0.41, y: 5.22, w: 5, h: 0.26, fontFace: BODY, fontSize: 9.5, color: "6B7A90", margin: 0, isTextBox: true });
  slide.addText(String(page), { x: 9.1, y: 5.22, w: 0.5, h: 0.26, align: "right", fontFace: BODY, fontSize: 10, color: "6B7A90", margin: 0, isTextBox: true });
}
function head(slide, text, x, y, w, size = 16, color = NAVY) {
  slide.addText(text, { x, y, w, h: 0.34, fontFace: BODY, fontSize: size, bold: true, color, margin: 0, valign: "middle", isTextBox: true });
}
function chip(slide, text, x, y, w, h, fill, color = WHITE, size = 10) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: Math.min(0.12, h / 2), fill: { color: fill }, line: { color: fill } });
  slide.addText(text, { x: x + 0.04, y, w: w - 0.08, h, align: "center", valign: "middle", fontFace: BODY, fontSize: size, bold: true, color, margin: 0, isTextBox: true });
}
function rArrow(slide, x, y, w = 0.2, h = 0.24, color = CYAN) {
  slide.addShape(pres.shapes.RIGHT_ARROW, { x, y, w, h, fill: { color }, line: { color } });
}
// horizontal chain of chips joined by arrows
function flow(slide, labels, x, y, totalW, h, fills, size = 10, gap = 0.3, colors) {
  const w = (totalW - gap * (labels.length - 1)) / labels.length;
  labels.forEach((t, i) => {
    const cx = x + i * (w + gap);
    chip(slide, t, cx, y, w, h, fills[i % fills.length], colors ? colors[i % colors.length] : WHITE, size);
    if (i < labels.length - 1) rArrow(slide, cx + w + 0.05, y + h / 2 - 0.11, gap - 0.1, 0.22);
  });
}
function arrowLine(slide, x1, y1, x2, y2, color = NAVY) {
  slide.addShape(pres.shapes.LINE, {
    x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1) || 0.001, h: Math.abs(y2 - y1) || 0.001,
    flipV: y2 < y1, flipH: x2 < x1, line: { color, width: 1.5, endArrowType: "triangle" },
  });
}

// ---------------- Slide 1: Title + team ----------------
{
  const s = pres.addSlide();
  s.background = { color: WHITE };
  s.addShape(pres.shapes.OVAL, { x: 6.3, y: -1.6, w: 6.2, h: 7.6, fill: { color: "E9F6FD" }, line: { color: "E9F6FD" } });
  s.addImage({ path: `${TPL}/p1_img1.jpeg`, x: 0.5, y: 0.25, w: 0.98, h: 0.6 });
  s.addShape(pres.shapes.LINE, { x: 1.68, y: 0.3, w: 0, h: 0.5, line: { color: "C9DCEB", width: 1 } });
  s.addImage({ path: `${TPL}/p1_img2.jpeg`, x: 1.84, y: 0.35, w: 1.08, h: 0.4 });
  s.addShape(pres.shapes.LINE, { x: 3.12, y: 0.3, w: 0, h: 0.5, line: { color: "C9DCEB", width: 1 } });
  s.addImage({ path: `${TPL}/p1_img3.jpeg`, x: 3.28, y: 0.34, w: 2.96, h: 0.45 });

  s.addText("ACM-W INDIA  ·  11TH EDITION", { x: 0.5, y: 1.02, w: 4.5, h: 0.3, fontFace: BODY, fontSize: 12, bold: true, color: "1491C4", margin: 0, isTextBox: true });
  s.addText([{ text: "VaniSign", options: { color: "1D6FE0" } }, { text: ": Learning Together in Indian Sign Language" }], { x: 0.5, y: 1.36, w: 5.35, h: 1.0, fontFace: "Arial", fontSize: 25, bold: true, color: "111111", margin: 0, valign: "top", isTextBox: true });
  bullets(s, [
    "**Problem:** most deaf children have hearing parents who **don't know sign language**",
    "**Child** learns NCERT lessons through **visuals + verified ISL**",
    "**Parent** learns the **exact signs** for this week's lesson",
    "**AI** spots misconceptions and **re-teaches in a new way**",
  ], 0.5, 2.48, 5.25, 1.3, 12.5, { space: 4 });
  s.addText("One lesson. Two learners. One shared language.", { x: 0.5, y: 3.86, w: 5.2, h: 0.32, fontFace: HEAD, fontSize: 14, bold: true, italic: true, color: INK, highlight: "FFF200", margin: 0, isTextBox: true });
  flow(s, ["Child learns", "Parent learns", "Learn together"], 0.5, 4.38, 5.25, 0.48, [CYAN, "1D8FD0", NAVY], 11, 0.32);

  card(s, 5.95, 1.05, 3.65, 3.95);
  s.addText("Team details", { x: 6.22, y: 1.22, w: 3.2, h: 0.45, fontFace: HEAD, fontSize: 21, bold: true, color: NAVY, margin: 0, isTextBox: true });
  const rows = [
    ["Team name: ", "PizzaWithCoke"],
    ["Track / theme: ", "AI for Social Good"],
    ["Institution & city: ", "Dronacharya College of Engineering, Gurugram"],
    ["Team lead: ", "Aarushi Prajapati"],
    ["Member: ", "Dhruvi Patel"],
    ["Faculty member: ", "Prof. Vimmi Malhotra"],
  ];
  rows.forEach(([k, v], i) => {
    const y = 1.78 + i * 0.52;
    s.addText([{ text: k, options: { bold: true, color: BLUE } }, { text: v, options: { color: "2F5FA8" } }],
      { x: 6.22, y, w: 3.2, h: 0.4, fontFace: BODY, fontSize: 11.5, margin: 0, valign: "middle", isTextBox: true });
    s.addShape(pres.shapes.LINE, { x: 6.22, y: y + 0.45, w: 3.1, h: 0, line: { color: "B9E2F4", width: 1 } });
  });
}

// ---------------- Slide 2: Problem ----------------
{
  const s = pres.addSlide();
  frame(s, "Problem Statement", "~150 words", 2);
  card(s, 0.41, 1.19, 4.58, 3.88, CARD);
  num(s, 1, 0.68, 1.4);
  head(s, "The problem", 1.25, 1.44, 3.5, 17);
  bullets(s, [
    "**Most deaf children are born to hearing parents** who don't know sign language",
    "Lessons are in English / Hindi, a **second language** for many deaf children",
    "Science words often have **no sign the family knows**",
    "So the child **can't ask for help** and the parent **can't explain**",
  ], 0.68, 1.9, 4.1, 1.38, 11, { space: 3 });

  // language-gap diagram
  const cy = 3.3;
  [["Deaf child", "learns via ISL + visuals", 0.68], ["Hearing parent", "speaks Hindi / English", 3.27]].forEach(([t, d, x]) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: cy, w: 1.45, h: 0.74, rectRadius: 0.1, fill: { color: WHITE }, line: { color: CYAN, width: 1.5 } });
    s.addText([{ text: t, options: { bold: true, color: NAVY, breakLine: true } }, { text: d, options: { color: MUTED, fontSize: 9 } }],
      { x: x + 0.03, y: cy, w: 1.39, h: 0.74, align: "center", valign: "middle", fontFace: BODY, fontSize: 11, margin: 0, isTextBox: true });
  });
  s.addShape(pres.shapes.LINE, { x: 2.13, y: cy + 0.37, w: 1.14, h: 0, line: { color: CORAL, width: 2, dashType: "dash" } });
  s.addShape(pres.shapes.OVAL, { x: 2.52, y: cy + 0.19, w: 0.36, h: 0.36, fill: { color: CORAL }, line: { color: CORAL } });
  s.addText("✕", { x: 2.52, y: cy + 0.19, w: 0.36, h: 0.36, align: "center", valign: "middle", fontFace: "Arial", fontSize: 13, bold: true, color: WHITE, margin: 0, isTextBox: true });
  s.addText("No shared language for the lesson", { x: 0.68, y: cy + 0.8, w: 4.04, h: 0.26, align: "center", fontFace: BODY, fontSize: 10.5, italic: true, bold: true, color: CORAL, margin: 0, isTextBox: true });

  head(s, "Chosen theme / track:", 0.68, 4.4, 4, 13);
  s.addText(runs("**AI for Social Good**: Education and Accessibility"), { x: 0.68, y: 4.7, w: 4.1, h: 0.3, fontFace: BODY, fontSize: 11.5, color: INK, margin: 0, isTextBox: true });

  const right = [
    ["Who is affected", [
      "**Deaf & hard-of-hearing children**, Class 1–8",
      "Their **hearing parents**, the first teachers at home",
      "**Special-school and inclusive-class teachers**",
    ]],
    ["Why it matters", [
      "No early full language → **language deprivation**",
      "Harms **reading, reasoning and confidence** for life",
      "Learning **stops at the school gate**",
    ]],
    ["Current gaps", [
      "ISL dictionaries give **single words**, not this week's lesson",
      "ISL textbook coverage is **still growing**",
      "Sign apps teach **the child alone**, never the family",
      "**No check** of whether the child understood",
    ]],
  ];
  right.forEach(([t, items], i) => {
    const y = 1.19 + i * 1.31;
    card(s, 5.11, y, 4.49, 1.2);
    num(s, i + 2, 5.3, y + 0.39);
    head(s, t, 5.88, y + 0.07, 3.5, 14.5);
    bullets(s, items, 5.88, y + 0.4, 3.64, 0.78, items.length > 3 ? 9.5 : 10.5, { space: 1 });
  });
}

// ---------------- Slide 3: Solution ----------------
{
  const s = pres.addSlide();
  frame(s, "Proposed Solution", "~200 words", 3);
  card(s, 0.41, 1.12, 9.19, 1.0, CARD);
  s.addText([{ text: "Our solution in one line:  ", options: { bold: true, color: NAVY, fontSize: 14 } },
    ...runs("a **visual + verified-ISL lesson** for the child and a **matching sign plan** for the parent")],
    { x: 0.62, y: 1.18, w: 8.8, h: 0.36, fontFace: BODY, fontSize: 11.5, color: INK, margin: 0, valign: "middle", isTextBox: true });
  flow(s, ["NCERT chapter", "AI builds the lesson", "Child: visuals + ISL", "Parent: weekly signs", "Together at home"],
    0.62, 1.6, 8.78, 0.38, [CYAN, NAVY, CYAN, CYAN, "1D8FD0"], 10, 0.3);

  const feats = [
    ["Child mode", [
      "**Picture cards**, one simple sentence each",
      "Tap a word → **verified ISLRTC sign video**",
      "**Interactive diagram** and animations, **no sound needed**",
      "**Picture quiz**, no writing",
    ]],
    ["Parent mode", [
      "AI picks **5–8 key signs** from this week's lesson",
      "**Camera mirror** to practise (never recorded)",
      "Plain **Hindi / English** concept notes",
      "**Progress view** of what the child understood",
    ]],
    ["Adaptive AI", [
      "Every question tied to **one concept**",
      "Wrong answer → **likely misconception**",
      "**Re-teach in a new format**, then re-test",
      "**Together mode**: parent signs, child finds it",
    ]],
  ];
  feats.forEach(([t, items], i) => {
    const x = 0.41 + i * 2.12;
    card(s, x, 2.26, 2.0, 2.84);
    num(s, i + 1, x + 0.18, 2.42, 0.4);
    head(s, t, x + 0.68, 2.45, 1.3, 13.5);
    bullets(s, items, x + 0.16, 3.0, 1.74, 2.05, 10.5, { space: 4 });
  });
  card(s, 6.77, 2.26, 2.83, 2.84, CARD);
  head(s, "What makes it unique", 6.93, 2.33, 2.6, 14, BLUE);
  s.addImage({ path: UI_IMG, x: 6.93, y: 2.7, w: 2.51, h: 1.41 });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 6.93, y: 2.7, w: 2.51, h: 1.41, rectRadius: 0.03, fill: { type: "none" }, line: { color: BORDER, width: 1 } });
  bullets(s, [
    "The **family is the learning unit**",
    "**Only verified ISL**, never AI-invented signs",
    "Checks **understanding**, not just delivery",
  ], 6.93, 4.2, 2.6, 0.85, 10, { space: 2 });
}

// ---------------- Slide 4: Technical approach ----------------
{
  const s = pres.addSlide();
  frame(s, "Technical Approach", "~150 words", 4);
  const nodes = [
    ["Input", "**NCERT chapter PDF** or a preloaded lesson"],
    ["AI processing", "**Gemini** extracts concepts and key words, simplifies text, writes **picture questions**"],
    ["Verified signs", "Key words matched to **ISLRTC videos**, **checked by a human**"],
    ["Child learns", "Concept cards, signs, diagram and **picture quiz**"],
    ["Parent + Together", "**Weekly signs**, notes, progress and **shared game**"],
  ];
  const nw = 1.6, gap = 0.3, ny = 1.1, nh = 1.08;
  nodes.forEach(([t, d], i) => {
    const x = 0.41 + i * (nw + gap);
    const hl = i === 1;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: ny, w: nw, h: nh, rectRadius: 0.08, fill: { color: hl ? "DCEFFC" : CARD }, line: { color: hl ? CYAN : BORDER, width: hl ? 1.5 : 1 }, shadow: shadow() });
    s.addText(t, { x: x + 0.06, y: ny + 0.07, w: nw - 0.12, h: 0.3, align: "center", fontFace: BODY, fontSize: 12.5, bold: true, color: NAVY, margin: 0, isTextBox: true });
    s.addText(runs(d), { x: x + 0.1, y: ny + 0.38, w: nw - 0.2, h: 0.66, align: "center", valign: "top", fontFace: BODY, fontSize: 9.5, color: INK, margin: 0, isTextBox: true });
    if (i < nodes.length - 1) rArrow(s, x + nw + 0.05, ny + 0.4, 0.2, 0.28);
  });
  const cx = 0.41 + 3 * (nw + gap) + nw / 2;
  const ly = 2.43, lh = 0.34, lx = 2.55, lw = 5.9;
  arrowLine(s, cx + 0.32, ny + nh, cx + 0.32, ly, CORAL);
  arrowLine(s, cx - 0.32, ly, cx - 0.32, ny + nh, TEAL);
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: lx, y: ly, w: lw, h: lh, rectRadius: 0.17, fill: { color: "FFF1EC" }, line: { color: CORAL, width: 1 } });
  s.addText([{ text: "AI adaptive loop:  ", options: { bold: true, color: CORAL } }, ...runs("wrong answer → **misconception found** → **re-teach in a new format** → re-test", "B23A1A")],
    { x: lx, y: ly, w: lw, h: lh, align: "center", valign: "middle", fontFace: BODY, fontSize: 10, color: INK, margin: 0, isTextBox: true });

  // layered tech stack diagram
  card(s, 0.41, 2.95, 4.5, 2.15);
  num(s, 1, 0.58, 3.05, 0.36);
  head(s, "Tech stack (layers)", 1.06, 3.06, 3, 14.5);
  const layers = [
    ["Frontend", "React + TypeScript · Tailwind 3.4 · camera mirror", CYAN],
    ["Backend", "Python **FastAPI** · **PyMuPDF** for chapter PDFs", "1D8FD0"],
    ["AI", "**Gemini API** (free tier) · cached demo outputs", NAVY],
    ["Data", "Supabase / SQLite · **ISLRTC sign list**", "2F6FC4"],
  ];
  layers.forEach(([k, v, c], i) => {
    const y = 3.46 + i * 0.34;
    chip(s, k, 0.6, y, 0.95, 0.28, c, WHITE, 10);
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 1.6, y, w: 3.13, h: 0.28, rectRadius: 0.06, fill: { color: "F3FAFE" }, line: { color: BORDER, width: 0.75 } });
    s.addText(runs(v), { x: 1.7, y, w: 3.0, h: 0.28, fontFace: BODY, fontSize: 9.5, color: INK, margin: 0, valign: "middle", isTextBox: true });
  });
  s.addText(runs("Hosting: Cloudflare Pages  ·  Total budget **₹0**"), { x: 0.6, y: 4.8, w: 4.1, h: 0.2, fontFace: BODY, fontSize: 9.5, color: MUTED, margin: 0, valign: "middle", isTextBox: true });

  // verified ISL content: where signs come from
  card(s, 5.1, 2.95, 4.5, 2.15);
  num(s, 2, 5.27, 3.05, 0.36);
  head(s, "Verified ISL content", 5.75, 3.06, 3.5, 14.5);
  s.addImage({ path: ISL_IMG, x: 5.27, y: 3.5, w: 2.2, h: 1.238 });
  s.addShape(pres.shapes.RECTANGLE, { x: 5.27, y: 3.5, w: 2.2, h: 1.238, fill: { type: "none" }, line: { color: BORDER, width: 1 } });
  s.addText("Example: ISL lesson shown beside the concept", { x: 5.27, y: 4.78, w: 2.2, h: 0.2, fontFace: BODY, fontSize: 8.5, italic: true, color: MUTED, margin: 0, isTextBox: true });
  bullets(s, [
    "**ISLRTC dictionary** for key words",
    "**NCERT ISL lessons** (DIKSHA) where available",
    "Every match **reviewed by a human**",
    "No sign? Shows **\"No verified sign yet\"**",
  ], 7.6, 3.5, 1.9, 1.5, 9.5, { space: 3 });
}

// ---------------- Slide 5: Impact & team ----------------
{
  const s = pres.addSlide();
  frame(s, "Impact & Team", "~100 words", 5);
  // impact chain
  const chain = ["Child understands", "Parent can sign", "Family talks"];
  chain.forEach((t, i) => {
    const x = 0.41 + i * 1.42;
    s.addShape(pres.shapes.CHEVRON, { x, y: 1.14, w: 1.54, h: 0.5, fill: { color: [CYAN, "1D8FD0", NAVY][i] }, line: { color: WHITE, width: 1 } });
    s.addText(t, { x: x + 0.26, y: 1.14, w: 1.1, h: 0.5, align: "center", valign: "middle", fontFace: BODY, fontSize: 9.5, bold: true, color: WHITE, margin: 0, isTextBox: true });
  });
  const items = [
    ["Social impact", ["Concepts in a **language the child understands**", "Parents can **finally talk about school** with their child"]],
    ["Scalability", ["Works for **any NCERT chapter, subject or language**", "Grows with **ISLRTC's verified signs** and school pilots"]],
    ["Sustainability", ["**₹0 stack**: free tiers and open web APIs", "**Free for families**; school partnerships and CSR later"]],
  ];
  items.forEach(([t, b], i) => {
    const y = 1.84 + i * 1.08;
    num(s, i + 1, 0.41, y + 0.02, 0.4);
    head(s, t, 0.98, y + 0.04, 3.7, 14.5);
    bullets(s, b, 0.98, y + 0.4, 3.75, 0.62, 11, { space: 2 });
  });

  card(s, 5.0, 1.12, 4.6, 3.95);
  head(s, "Team roles", 5.22, 1.22, 3, 15);
  const hdr = (t) => ({ text: t, options: { bold: true, color: WHITE, fill: { color: "0B95C9" }, fontSize: 10.5 } });
  const c = (t, b = false) => ({ text: t, options: { bold: b, fontSize: 9.5, color: b ? INK : "3D4B63" } });
  s.addTable([
    [hdr("Member"), hdr("Role"), hdr("Key skills")],
    [c("Team lead\nAarushi Prajapati", true), c("Frontend, UX, visuals and accessibility"), c("React, TypeScript, Tailwind, SVG")],
    [c("Member\nDhruvi Patel", true), c("AI and backend, ISL content check"), c("Python, FastAPI, Gemini AI")],
    [c("Faculty mentor\nProf. Vimmi Malhotra", true), c("Guidance and review"), c("Dronacharya College of Engineering")],
  ], { x: 5.22, y: 1.6, w: 4.18, colW: [1.4, 1.5, 1.28], rowH: [0.34, 0.58, 0.58, 0.58], fontFace: BODY, border: { type: "solid", color: "BFE3F3", pt: 1 }, valign: "middle", margin: 0.05 });
  head(s, "Roadmap", 5.22, 3.9, 3, 12.5);
  flow(s, ["MVP: 1 chapter", "Pilot: 10–20 families", "Scale: classes, languages"], 5.22, 4.3, 4.18, 0.58, [CYAN, "1D8FD0", NAVY], 9.5, 0.27);
}

// pptxgenjs can't colour bullet dots; give every bullet the same cyan dot
(async () => {
  const out = path.join(__dirname, "VaniSign-Idea-Proposal.pptx");
  await pres.writeFile({ fileName: out });
  const JSZip = require("jszip");
  const fs = require("fs");
  const zip = await JSZip.loadAsync(fs.readFileSync(out));
  for (const name of Object.keys(zip.files).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n))) {
    const xml = await zip.file(name).async("string");
    zip.file(name, xml.replace(/<a:buSzPct /g, `<a:buClr><a:srgbClr val="${CYAN}"/></a:buClr><a:buSzPct `));
  }
  fs.writeFileSync(out, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
  console.log("wrote", out);
})();
