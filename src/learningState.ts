export type FamilyRole = "parent" | "child";
export type ConceptStatus = "learning" | "understood" | "needs practice";

export interface LearningState {
  family: Record<string, string | undefined>;
  concepts: Record<string, ConceptStatus | undefined>;
  practised: string[];
  sessions: number;
}

export const emptyLearningState = (): LearningState => ({
  family: {},
  concepts: {},
  practised: [],
  sessions: 0,
});
