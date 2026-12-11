# VaniSign feature report

VaniSign helps Deaf and hard-of-hearing children and their families learn school concepts together through Indian Sign Language (ISL). The playable lesson covers the human digestive system. A separate photosynthesis demo shows how educators can build a lesson draft from a PDF.

## Included features

| Area | What users can do |
| --- | --- |
| Welcome and accessibility | Watch, skip, or replay the animated 3D storybook entrance. Read the welcome guide and explore a sample lesson. The UI supports keyboard navigation, reduced motion, and an illustrated fallback when WebGL is unavailable. |
| Family accounts | Verify one family email, sign in with shared credentials, and choose the Parent or Child dashboard. Save the learner’s class, school board, language, and ISL experience. A device-only demo is also available when cloud accounts are unconfigured. |
| Child learning | Choose Science, the digestive-system chapter, and one concept or the whole chapter. Watch the in-page ISL lesson, read its summary, explore the interactive diagram, and follow a bite of food through five digestive organs. |
| Quiz and progress | Answer picture questions, get immediate feedback, and try a curated retest after a wrong answer. Local Qwen can offer a simpler explanation and one chapter-grounded retest for adult approval. Continue Learning resumes the saved video position, diagram step, or quiz. |
| Parent dashboard | See concepts understood and needing practice, tracked signs, and completed family activities. Read notes in English or Hindi, use the camera mirror for private practice, and mark verified signs as practised. |
| Together Mode | Take turns revealing or signing a word and pointing to the matching part of the digestive-system diagram. Swap roles and see the round results. |
| AI Parent Companion | Ask local Qwen about the digestive lesson in English or Hindi, see a chapter note, and get a family activity from a curated set. Lesson notes, vocabulary lookup, and Together Mode also work without Qwen. |
| AI Lesson Studio | Upload a text-based PDF or paste chapter text. Local Qwen drafts concepts, vocabulary, parent notes, quizzes, retests, and Together Mode activities with source references. Educators can edit the unreviewed draft or export JSON. |
| ISL vocabulary | See curated meanings and ISLRTC sources. Exact matches show a 100% score. TF-IDF matches are labelled as suggestions, and unavailable signs are flagged. Verified Cell and Chlorophyll videos play inline. |
| Photosynthesis demo | Download the source PDF or load the clearly labelled cached Qwen draft on the live site without running inference. The draft retains its source references and Hindi review flag. |

## Availability and verification

The Vercel site serves the React, TypeScript, and Vite frontend. InsForge and PostgreSQL handle family accounts and progress. Live AI requires local Ollama with Qwen2.5-1.5B-Instruct. The [README](README.md) contains exact setup commands, architecture, and licenses.

Local checks covered real Qwen PDF generation, adaptive retest approval and fallback, and English and Hindi Parent Companion replies. Chrome checks covered both inline ISL videos on desktop and with mobile emulation. Sign-in and resume were exercised with a simulated backend, and the migrations passed isolated PostgreSQL checks. Live email delivery and cross-device saves with a real account remain unverified.

Photosynthesis is a Studio demo. The digestive system is the playable child lesson. Scanned PDFs need OCR or pasted text, AI drafts need review, and sign coverage is limited to the curated library. Parent and Child are views within one shared account.
