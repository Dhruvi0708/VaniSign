import Ajv, { type JSONSchemaType } from "ajv";
import { concepts } from "../src/lessonContent";
import { localModel, type CompanionAnswer } from "../src/lessonDraft";
import { LessonError } from "./lessonStudio.mjs";

const ajv = new Ajv();
const validInput = ajv.compile<{ question: string; conceptId: string; language: "en" | "hi" }>({
  type: "object", required: ["question", "conceptId", "language"], additionalProperties: false,
  properties: {
    question: { type: "string", minLength: 1, maxLength: 400, pattern: "\\S" },
    conceptId: { type: "string", enum: concepts.map(({ id }) => id) },
    language: { type: "string", enum: ["en", "hi"] },
  },
});
const replyText = { type: "string", minLength: 12, maxLength: 400 } as const;
const activities = {
  diagram: {
    en: "Find the body part on the lesson diagram. Take turns pointing to it and explaining its job.",
    hi: "पाठ के चित्र में इस अंग को ढूँढ़ें। बारी-बारी से उस पर उँगली रखें और उसका काम समझाएँ।",
  },
  draw: {
    en: "Draw the body's food path together using the lesson diagram. Mark where this body part fits.",
    hi: "पाठ के चित्र की मदद से साथ मिलकर भोजन का रास्ता बनाएँ। उस पर इस अंग की जगह दिखाएँ।",
  },
  match: {
    en: "Write this body part's name and one fact from the lesson on separate cards. Match them using the diagram.",
    hi: "इस अंग का नाम और पाठ में बताया गया उसका काम अलग-अलग पर्चियों पर लिखें। चित्र की मदद से उनका मिलान करें।",
  },
};
const schema: JSONSchemaType<{ answer: string; activity: keyof typeof activities }> = {
  type: "object", required: ["answer", "activity"], additionalProperties: false,
  properties: { answer: replyText, activity: { type: "string", enum: ["diagram", "draw", "match"] } },
};
const validAnswer = ajv.compile(schema);

export async function answerParentQuestion(
  input: unknown,
  signal: AbortSignal,
  chat: (body: object, signal: AbortSignal) => Promise<unknown>,
): Promise<CompanionAnswer> {
  if (!validInput(input)) throw new LessonError(400, "Choose a concept, language, and question.");
  const concept = concepts.find(({ id }) => id === input.conceptId)!;
  const chapter = concepts.map(({ title, text, hi }) =>
    `${title}: ${input.language === "hi" ? hi : text}`).join("\n");
  const replyLanguage = input.language === "hi" ? "Hindi in Devanagari script" : "English";
  const source = input.language === "hi" ? concept.hi : concept.text;
  const timeout = AbortSignal.timeout(45_000);
  let result;
  try {
    result = await chat({
      model: localModel,
      stream: false,
      format: schema,
      options: { temperature: 0, num_ctx: 4096, num_predict: 280, repeat_penalty: 1.15 },
      messages: [
        { role: "system", content: `Help a parent with one question about the Human digestive system. Write one short answer in ${replyLanguage}, using only the supplied facts and preserving their meaning. If the lesson cannot answer the question, say so. Do not give sign instructions or links. Choose an activity code: diagram to point out a body part, draw to trace the food path, or match to pair a part with its job. Return exactly one JSON object with both keys, like {"answer":"...","activity":"diagram"}.\nLesson:\n${chapter}` },
        { role: "user", content: JSON.stringify({ focus: concept.title, focusFact: source, parentQuestion: input.question }) },
      ],
    }, AbortSignal.any([signal, timeout])) as { done?: boolean; message?: { content?: string } };
  } catch {
    throw new LessonError(timeout.aborted ? 504 : 502, "Qwen could not finish the reply.");
  }

  let answer: unknown;
  try { answer = JSON.parse(result?.message?.content ?? ""); }
  catch { throw new LessonError(422, "Qwen returned invalid reply JSON."); }
  if (!result.done || !validAnswer(answer)) {
    throw new LessonError(422, "Qwen could not produce a valid reply.");
  }
  const letters = answer.answer.match(/\p{L}/gu)?.length ?? 0;
  const hindi = answer.answer.match(/\p{Script=Devanagari}/gu)?.length ?? 0;
  if (letters < 8 || /[<>]/.test(answer.answer) || (input.language === "hi" ? hindi < letters / 2 : hindi > 0)) {
    throw new LessonError(422, "Qwen could not produce a valid reply in the selected language.");
  }
  return { answer: answer.answer, activity: activities[answer.activity][input.language] };
}
