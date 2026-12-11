import Ajv, { type JSONSchemaType } from "ajv";
import { concepts } from "../src/lessonContent";
import { localModel, type DigestiveRetest } from "../src/lessonDraft";
import { LessonError } from "./lessonStudio.mjs";

const ajv = new Ajv();
const validInput = ajv.compile<{ conceptId: string; selectedId: string }>({
  type: "object", additionalProperties: false, required: ["conceptId", "selectedId"],
  properties: {
    conceptId: { type: "string", maxLength: 20 },
    selectedId: { type: "string", maxLength: 20 },
  },
});

const schema: JSONSchemaType<DigestiveRetest> = {
  type: "object", additionalProperties: false, required: ["explanation", "question", "answerId", "sourceQuote"],
  properties: {
    explanation: { type: "string", minLength: 12, maxLength: 180, pattern: "^[^<>\\r\\n]+$" },
    question: { type: "string", minLength: 12, maxLength: 120, pattern: "^[^<>?\\r\\n]+\\?$" },
    answerId: { type: "string", enum: concepts.map(({ id }) => id) },
    sourceQuote: { type: "string", minLength: 1, maxLength: 180 },
  },
};
const validDraft = ajv.compile(schema);
const words = (text: string) => text.toLowerCase().replace(/[^a-z]+/g, " ").trim();

export async function draftDigestiveRetest(
  input: unknown,
  signal: AbortSignal,
  chat: (body: object, signal: AbortSignal) => Promise<unknown>,
): Promise<DigestiveRetest> {
  if (!validInput(input)) throw new LessonError(400, "Choose a quiz question and answer.");
  const concept = concepts.find(({ id }) => id === input.conceptId);
  const selected = concepts.find(({ id }) => id === input.selectedId);
  if (!concept || !selected || selected === concept) {
    throw new LessonError(400, "Choose a valid incorrect quiz answer.");
  }

  let result;
  try {
    result = await chat({
      model: localModel, stream: false, format: schema,
      options: { temperature: 0, num_ctx: 2048, num_predict: 260 },
      messages: [
        { role: "system", content: "Write an unreviewed picture quiz retest for a child. Use only the supplied chapter sentence for facts. Explain the idea directly in one or two short sentences with everyday words. Write one new 'Which part' or 'Where' question whose answer is the target body part. Omit the target name from the question. Copy the chapter sentence verbatim to sourceQuote. Return only JSON." },
        { role: "user", content: JSON.stringify({
          chapter: "Human digestive system",
          chapterSentence: concept.text,
          target: { id: concept.id, name: concept.title },
          mistakenAnswer: selected.title,
          existingQuestions: [concept.quiz, concept.retry],
        }) },
      ],
    }, AbortSignal.any([signal, AbortSignal.timeout(25_000)])) as { done?: boolean; message?: { content?: string } };
  } catch {
    throw new LessonError(502, "Ollama could not finish the retest.");
  }

  let draft: unknown;
  try { draft = JSON.parse(result?.message?.content ?? ""); }
  catch { throw new LessonError(422, "Qwen returned invalid retest JSON."); }
  if (!result.done || !validDraft(draft) || draft.answerId !== concept.id || draft.sourceQuote !== concept.text) {
    throw new LessonError(422, "Qwen returned a retest that could not be validated.");
  }
  const question = words(draft.question);
  if (!/^(which|where) /.test(question)
    || ` ${question} `.includes(` ${words(concept.title)} `)
    || [concept.quiz, concept.retry].some((prompt) => words(prompt) === question)
    || !words(draft.explanation)) {
    throw new LessonError(422, "Qwen returned an unsuitable retest question.");
  }
  return draft;
}
