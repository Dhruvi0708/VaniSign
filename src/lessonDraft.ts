export const localModel = "qwen2.5:1.5b-instruct";
export const minChapterLength = 80;
export const maxChapterLength = 6500;
export const localDraftRoute = "/api/local-lesson";

export interface LessonDraft {
  title: string;
  summary: string;
  concepts: { title: string; explanation: string }[];
  questions: {
    question: string;
    choices: string[];
    correctChoice: number;
    explanation: string;
  }[];
}

export type ModelStatus =
  | { state: "ready" }
  | { state: "offline" | "missing"; message: string };
