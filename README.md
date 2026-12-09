# VaniSign

**One lesson. Two learners. One shared language.**

VaniSign helps Deaf and hard-of-hearing children and their hearing parents learn the same school concepts through Indian Sign Language (ISL). Children watch, explore, and answer picture questions. Parents learn the signs and ideas from the same lesson so they can continue the conversation at home.

![Original VaniSign front-page design concept](vanisign-front-page.png)

## The idea

A child can learn a concept in class and still have trouble discussing it at home if their family does not share the signs for that topic. A general sign dictionary helps with individual words, while a textbook explains the subject. VaniSign connects both to the same lesson and gives the family an activity to practise together.

The demo uses the **human digestive system** to show how this can work. A learner might explore the small intestine and answer a picture question about where nutrients enter the blood. Their parent can read the same concept in Hindi or English, look up the related signs, and use the sign-and-point game to revisit the diagram with their child.

## What the demo includes

### Family setup and lesson selection

On a first visit, families enter the learner’s name, class, school board, and ISL experience. They also enter the parent’s name and ISL experience and choose Hindi or English for the parent’s notes. This profile is saved in the current browser.

Lesson selection happens afterward. Choose **Science → Human digestive system**, then select a single concept or the whole chapter. The five concepts are the mouth, food pipe, stomach, small intestine, and large intestine.

### Child lesson

1. Watch an embedded digestion explanation in Indian Sign Language from ISH News. The video screen also has a written summary.
2. Tap a body part on the diagram or use **Follow the food** to see the path through the digestive system.
3. Open highlighted words for short definitions, Hindi equivalents, and ISLRTC references where available.
4. Answer picture questions. A wrong answer opens a different explanation and a new question on the same concept.
5. Continue to the shared game or view learning progress after the quiz.

### Parent practice and progress

- Seven lesson-linked words give parents a manageable set to look up and practise. An everyday signs pack covers words such as *eat*, *sleep*, and *help*.
- Short Hindi and English notes make it easier to explain the same concepts at home.
- The optional camera mirror shows a local live preview for self-practice. The website does not record or upload the camera feed.
- The dashboard shows concepts the learner has understood, concepts that need practice, and completed shared activities. The parent can also mark signs as practised.

### Together mode

One person reveals a word and signs it while the other taps the matching part of the digestive system. The family can swap roles and see how many parts they matched together.

## Run locally

Use Node.js. The demo has no package dependencies or build step.

```sh
node preview.cjs
```

Open [VaniSign on your computer](http://127.0.0.1:4173/). The local server listens on the loopback interface. An internet connection is needed to play the external video and open dictionary links. Camera practice requires browser permission.

To try the full flow, open **Learn a lesson**, complete family setup, and choose **Science → Human digestive system → Small intestine**. After watching or reading the video summary, continue to the diagram and take the focused picture quiz. Choose **Whole chapter** in the lesson picker to study and practise all five concepts.

## How it works

| File | Purpose |
| --- | --- |
| [index.html](index.html) | Welcome page and activity entry points |
| [learning.html](learning.html) | Family setup, lesson picker, video, learner activities, parent practice, game, and dashboard |
| [app.js](app.js) | Built-in lesson data, screen navigation, quiz feedback, camera preview, and browser storage |
| [styles.css](styles.css) | Responsive layouts, focus styles, and decorative ripples that respect reduced-motion preferences |
| [preview.cjs](preview.cjs) | Local preview server built with Node.js |
| [Project proposal](VaniSign-Idea-Proposal.pptx) | Original motivation, product design, and implementation plan |

The prototype uses HTML, CSS, and vanilla JavaScript. It stores the family profile and progress in local storage, so this demo’s progress is specific to the browser and address used. The lesson content and quiz feedback are built in and run without an AI service.

## ISL content and accessibility

The lesson can be followed without audio. It uses labelled controls, diagrams and picture answers, keyboard navigation, and visual quiz feedback. The embedded video includes a captions control when captions are available from the provider.

VaniSign links to official ISLRTC dictionary resources. Some terms point to a dictionary listing, while words without a verified match are labelled **No verified sign yet**. VaniSign does not generate signs or score a parent’s signing. [ISLRTC dictionary](https://islrtc.nic.in/isl-dictionary/) · [Digestion video by ISH News](https://www.youtube.com/watch?v=DVUVUhgm2EA)

## Planned work

- Support more subjects, chapters, and parent-note languages.
- Connect a lesson-generation service to process chapter PDFs, suggest concept explanations, and draft picture questions for review. The current PDF picker does not process files.
- Expand the human-reviewed ISL vocabulary and add inline sign playback when a verified source supports embedding.
- Test with Deaf learners, families, and educators and use their feedback to improve the lesson and practice flows.
- Explore teacher views and cross-device family progress after the single-device demo.
