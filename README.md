# VaniSign

**One lesson. Two learners. One shared language.**

VaniSign helps Deaf and hard-of-hearing children and their hearing parents learn the same school concepts through Indian Sign Language (ISL). Children watch, explore, and answer picture questions. Parents learn the signs and ideas from the same lesson so they can continue the conversation at home.

![VaniSign storybook with two children, miniature trees and books](assets/storybook-world.webp)

## The idea

A child can learn a concept in class and still have trouble discussing it at home if their family does not share the signs for that topic. A general sign dictionary helps with individual words, while a textbook explains the subject. VaniSign connects both to the same lesson and gives the family an activity to practise together.

The demo uses the **human digestive system** to show how this can work. A learner might explore the small intestine and answer a picture question about where nutrients enter the blood. Their parent can read the same concept in Hindi or English, look up the related signs, and use the sign-and-point game to revisit the diagram with their child.

## What the demo includes

### Storybook entrance

The first visit in each browser session opens a six-second storybook scene. Two children emerge from an illustrated learning world, then the VaniSign letters form above the book. **Skip Intro** opens the welcome page immediately, and **Replay Intro** is available there. Section links and reduced-motion preferences open the welcome page directly. When WebGL 2 is unavailable, an illustrated version plays through the same reveal. The entrance works without audio.

### Family setup and lesson selection

Create one family account and verify its email. Then save the learner’s name, class, school board, and ISL experience. When signing in, use the same family email and password and choose **Parent** or **Child**. The parent dashboard opens family setup, sign practice, and learner progress. The child dashboard opens lessons, picture quizzes, and the shared game.

Lesson selection happens afterward. Choose **Science → Human digestive system**, then select a single concept or the whole chapter. The five concepts are the mouth, food pipe, stomach, small intestine, and large intestine.

### Child lesson

1. Watch an embedded digestion explanation in Indian Sign Language from ISLRTC. The video screen also has a written summary.
2. Tap a body part on the diagram or use **Follow the food** to see the path through the digestive system.
3. Open highlighted words for short definitions, Hindi equivalents, and ISLRTC references where available.
4. Answer picture questions. A wrong answer opens a different explanation and a new question on the same concept.
5. Continue to the shared game or view learning progress after the quiz.

The Child dashboard shows **Continue Learning** when a lesson is in progress. It resumes the saved video position, diagram step, or quiz question after sign-in, including on another device.

### Parent practice and progress

- Seven lesson-linked words give parents a manageable set to look up and practise. An everyday signs pack covers words such as *eat*, *sleep*, and *help*.
- Short Hindi and English notes make it easier to explain the same concepts at home.
- The optional camera mirror shows a local live preview for self-practice. The website does not record or upload the camera feed.
- The dashboard shows concepts the learner has understood, concepts that need practice, and completed shared activities. The parent can also mark signs as practised.

### Together mode

One person reveals a word and signs it while the other taps the matching part of the digestive system. The family can swap roles and see how many parts they matched together.

## Run locally

Use Node.js 20.19+ or 22.12+. Install dependencies and start Vite from the project folder.

```sh
npm ci
npm run dev
```

Open [VaniSign on your computer](http://localhost:5173/). Run `npm run build` to check the types and build the production site into `dist/`. Run `npm run preview` to serve the built site locally. The digestion video is bundled with the site. An internet connection is needed to open dictionary links. Camera practice requires browser permission.

For cloud accounts, copy `.env.example` to `.env.local` and provide your InsForge project URL and public anonymous key. Link the intended InsForge project and apply the migration in `migrations/`. Set the same two public variables in Vercel for production builds. Keep the InsForge admin key server-side. The device-only demo remains available without backend configuration.

To try the full flow, open the welcome page and select **Start learning**. Sign in as **Parent** to complete family setup for a new account, or choose **Child** to open the learner dashboard. From Lessons, choose **Science → Human digestive system → Small intestine**. After watching or reading the video summary, continue to the diagram and take the focused picture quiz. Choose **Whole chapter** in the lesson picker to study and practise all five concepts.

### VaniSign AI Lesson Studio

Install and open [Ollama](https://ollama.com/download), then download the model once. Start Ollama with `ollama serve` if the app is not already running.

```sh
ollama pull qwen2.5:1.5b-instruct
npm run dev
```

Open VaniSign on localhost and choose **AI Lesson Studio** in the learning navigation, or **Open AI Lesson Studio** in the lesson picker. Use **Check connection** to verify the model is available. Paste an excerpt of 80–6,500 characters or choose a text-based PDF up to 12 MB. Set **First PDF page** to the start of your chapter before choosing the file. The reader extracts up to 24 pages from there, within the character limit. References use PDF page positions. Scanned PDFs need text copied from another source.

Qwen drafts simplified concepts, vocabulary, Hindi and English parent notes, paired quizzes and retests, and Together Mode activities. References show the PDF page or pasted-text paragraph and its source wording. The Studio checks that reference IDs resolve to real excerpts and builds quiz answers from words found in those excerpts. If Qwen returns unusable Hindi, the Studio supplies a Hindi reading prompt and flags it for editing. Educators can edit each field, change references, and download the current draft as JSON. All drafts are marked **Unreviewed**. Check facts, translations, and answer keys against the source before sharing. Drafts stay in the page for the current visit unless downloaded.

The browser reads PDFs on the device, and the local Vite server sends only the excerpt to Ollama at `127.0.0.1:11434`. Inference requires no API key or paid API. `npm run preview` also supports the local service after building. The hosted Vercel site shows local setup instructions for drafting.

#### ISL vocabulary retrieval

The Studio matches the draft’s vocabulary against the curated library in [islVocabulary.ts](src/islVocabulary.ts) and recomputes results when educators edit terms. Normalized terms and curated aliases can match exactly. Other terms use cosine similarity over TF-IDF-weighted words and character trigrams. Related entries show a similarity percentage for review and leave the requested sign marked **No verified sign yet**. The JSON export includes these statuses, the curated meanings, and the source links.

The library distinguishes term-specific entries and learning videos from alphabetical dictionary lists. An index link names the headword to find on the page. Matching runs locally, uses a starter set of confirmed headwords, and assigns no model-generated signs. [Official ISLRTC dictionary](https://islrtc.nic.in/isl-dictionary/)

Exact matches with a curated video can play inside the Studio. The player loads when an educator opens it and requires an internet connection. The original ISLRTC source link remains available.

#### Digestive-system retests

After a missed picture-quiz question on localhost, Qwen drafts a simpler explanation and one retest from the lesson's concept text. Open **AI retest · adult review** to compare the explanation, question and expected answer with the chapter sentence. Approving the draft starts a retest with the same picture choices and progress tracking. The curated retest is available immediately and is used on the hosted site or when resuming a saved retest.

#### AI Parent Companion

The parent dashboard highlights digestive-system concepts that need practice. Ask Qwen about the lesson in English or Hindi, or choose Hindi replies for questions typed in Latin letters. Questions and the selected concept are sent to local Ollama. Lesson notes, ISLRTC vocabulary lookup, and Together Mode are available even when Ollama is offline or on the hosted site.

## How it works

| File | Purpose |
| --- | --- |
| [index.html](index.html) and [learning.html](learning.html) | Vite entry pages for the welcome and learning screens |
| [src/welcome.tsx](src/welcome.tsx) | React welcome page, illustrated learning flow, and pointer motion |
| [src/IntroExperience.tsx](src/IntroExperience.tsx) and [src/storybookScene.ts](src/storybookScene.ts) | Intro controls, GSAP timeline, and lazy-loaded Three.js scene |
| [src/learning.tsx](src/learning.tsx) | React components for family setup, lesson selection, quiz, parent practice, shared game, and progress |
| [src/lessonContent.ts](src/lessonContent.ts) | Digestion concepts, bilingual notes, and sign references |
| [src/learningController.ts](src/learningController.ts) | Typed lesson, quiz, game, media, and browser-storage behavior |
| [styles.css](styles.css) | Responsive presentation, focus styles, and reduced-motion support |
| [vite.config.mts](vite.config.mts) | Vite configuration for the two page entries |
| [vercel.json](vercel.json) | Production build and output settings for Vercel |

The frontend uses React, TypeScript, and Vite with shared CSS. InsForge handles authentication, while PostgreSQL stores the family profile, concept progress, sign practice, and completed games for linked accounts. The dashboard reads the latest saved progress when a family member opens the app. The device-only demo stores progress in the browser. The lesson content and quiz feedback are built in.

Run `npm run build:storybook` to regenerate the Meshopt-compressed GLB from the original character and prop geometry. The materials use solid colours, and the welcome illustration is a compressed WebP rendered from the same models.

## ISL content and accessibility

The lesson can be followed without audio. It uses labelled controls, diagrams and picture answers, keyboard navigation, and visual quiz feedback. The ISL video retains the captions included in the supplied recording, and the lesson screen provides a written summary.

VaniSign links to official ISLRTC dictionary resources. Some terms point to a dictionary listing, while words without a verified match are labelled **No verified sign yet**. VaniSign does not generate signs or score a parent’s signing. [ISLRTC dictionary](https://islrtc.nic.in/isl-dictionary/)

## Planned work

- Support more subjects, chapters, and parent-note languages.
- Expand the human-reviewed ISL vocabulary and add inline sign playback when a verified source supports embedding.
- Test with Deaf learners, families, and educators and use their feedback to improve the lesson and practice flows.
- Explore teacher views and cross-device family progress after the single-device demo.
