export const localModel = "qwen2.5:1.5b-instruct";
export const minChapterLength = 80;
export const maxChapterLength = 6500;
export const localDraftRoute = "/api/local-lesson";
export const localRetestRoute = localDraftRoute + "/retest";
export const localCompanionRoute = localDraftRoute + "/companion";

export interface CompanionAnswer {
  answer: string;
  activity: string;
}

export interface DigestiveRetest {
  explanation: string;
  question: string;
  answerId: string;
  sourceQuote: string;
}

export type ChapterInput =
  | { kind: "text"; text: string }
  | { kind: "pdf"; name: string; pages: { number: number; text: string }[] };

export interface SourcePassage {
  id: string;
  locator: string;
  excerpt: string;
}

export interface Referenced {
  source: string;
}

export interface LessonContent {
  title: string;
  summary: string;
  source: string;
  concepts: (Referenced & { title: string; explanation: string })[];
  vocabulary: (Referenced & { term: string; meaning: string })[];
}

export interface FamilyContent {
  parentNotes: {
    english: Referenced & { text: string };
    hindi: Referenced & { text: string; needsTranslation?: boolean };
  };
  activities: (Referenced & { title: string; instructions: string })[];
}

export interface DraftQuestion {
  question: string;
  choices: string[];
  correctChoice: number;
  explanation: string;
}

export interface AssessmentContent {
  assessments: (Referenced & { quiz: DraftQuestion; retest: DraftQuestion })[];
}

export interface LessonDraft extends LessonContent, FamilyContent, AssessmentContent {
  reviewStatus: "unreviewed";
  sourceName: string;
  sources: SourcePassage[];
}

export type ModelStatus =
  | { state: "ready" }
  | { state: "offline" | "missing"; message: string };
