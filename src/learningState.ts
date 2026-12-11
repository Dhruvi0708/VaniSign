export type FamilyRole = "parent" | "child";
export type ConceptStatus = "learning" | "understood" | "needs practice";

export interface LessonCheckpoint {
  stage: "watch" | "learn" | "quiz" | "done";
  focus: number | null;
  position: number;
  retry: boolean;
  updatedAt: number;
}

export interface LearningState {
  family: Record<string, string | undefined>;
  concepts: Record<string, ConceptStatus | undefined>;
  practised: string[];
  sessions: number;
  checkpoint: LessonCheckpoint | null;
}

export const emptyLearningState = (): LearningState => ({
  family: {},
  concepts: {},
  practised: [],
  sessions: 0,
  checkpoint: null,
});
