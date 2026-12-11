import { createClient } from "@insforge/sdk";
import type {
  ConceptStatus,
  FamilyRole,
  LearningState,
  LessonCheckpoint,
} from "./learningState";

const baseUrl = import.meta.env.VITE_INSFORGE_URL;
const anonKey = import.meta.env.VITE_INSFORGE_ANON_KEY;
export const backend =
  baseUrl && anonKey ? createClient({ baseUrl, anonKey }) : null;

export interface FamilyAccount {
  role: FamilyRole;
  profile: LearningState["family"];
  concepts: LearningState["concepts"];
  signs: Record<string, boolean>;
  sessions: number;
  checkpoint?: LessonCheckpoint | null;
}

interface ProgressWrite {
  id: string;
  p_profile?: LearningState["family"];
  p_concepts: Record<string, ConceptStatus>;
  p_signs: Record<string, boolean>;
  p_activity?: string;
  p_checkpoint?: LessonCheckpoint;
}

async function rpc<T>(
  name: string,
  args?: Record<string, unknown>,
): Promise<T> {
  if (!backend)
    throw new Error("Cloud accounts are unavailable on this deployment.");
  const { data, error } = await backend.database.rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}

export const getAccount = () => rpc<FamilyAccount | null>("vanisign_account");

export function enroll() {
  return rpc<FamilyAccount>("vanisign_enroll", {
    p_role: "parent",
  });
}

export function createFamilySync(
  userId: string,
  account: FamilyAccount,
  report: (status: string) => void,
) {
  const key = "vanisign-sync-v1:" + userId;
  let pending: ProgressWrite[] = [];
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (Array.isArray(saved)) pending = saved;
  } catch {
    // A disabled or unavailable local store should not stop cloud saves.
  }

  const initial: LearningState = {
    family: account.profile,
    concepts: { ...account.concepts },
    practised: [],
    sessions: account.sessions,
    checkpoint: account.checkpoint ?? null,
  };
  const checklist = { ...account.signs };
  for (const write of pending) {
    if (write.p_profile) initial.family = write.p_profile;
    if (
      write.p_checkpoint &&
      write.p_checkpoint.updatedAt > (initial.checkpoint?.updatedAt ?? 0)
    ) {
      initial.checkpoint = write.p_checkpoint;
    }
    Object.assign(initial.concepts, write.p_concepts);
    Object.assign(checklist, write.p_signs);
  }
  initial.practised = Object.keys(checklist).filter((word) => checklist[word]);
  let previous = structuredClone(initial);
  let running: Promise<void> | null = null;
  let stopped = false;

  function persistQueue() {
    try {
      if (pending.length) localStorage.setItem(key, JSON.stringify(pending));
      else localStorage.removeItem(key);
    } catch {
      // Still attempt the cloud save when browser storage is unavailable.
    }
  }

  async function drain() {
    while (!stopped && pending.length) {
      report("Saving to your family account…");
      const { id, ...args } = pending[0];
      try {
        await rpc<void>(
          args.p_checkpoint ? "vanisign_sync_lesson" : "vanisign_save",
          args,
        );
        pending = pending.filter((write) => write.id !== id);
        persistQueue();
      } catch {
        if (!stopped)
          report(
            "Progress is waiting to sync. Check your connection and try again.",
          );
        return;
      }
    }
    if (!stopped) report("Synced to your family account.");
  }

  function flush() {
    if (stopped) return Promise.resolve();
    running ??= drain().finally(() => {
      running = null;
    });
    return running;
  }

  function save(state: LearningState) {
    if (stopped) return;
    const write: ProgressWrite = {
      id: crypto.randomUUID(),
      p_concepts: {},
      p_signs: {},
    };
    if (account.role === "parent") {
      if (JSON.stringify(state.family) !== JSON.stringify(previous.family))
        write.p_profile = { ...state.family };
      for (const word of new Set([...state.practised, ...previous.practised])) {
        if (
          state.practised.includes(word) !== previous.practised.includes(word)
        ) {
          write.p_signs[word] = state.practised.includes(word);
        }
      }
    }
    for (const [concept, status] of Object.entries(state.concepts)) {
      if (status && previous.concepts[concept] !== status)
        write.p_concepts[concept] = status;
    }
    if (state.sessions > previous.sessions)
      write.p_activity = crypto.randomUUID();
    if (
      state.checkpoint &&
      state.checkpoint.updatedAt !== previous.checkpoint?.updatedAt
    ) {
      write.p_checkpoint = state.checkpoint;
    }
    previous = structuredClone(state);
    if (
      write.p_profile ||
      write.p_activity ||
      write.p_checkpoint ||
      Object.keys(write.p_concepts).length ||
      Object.keys(write.p_signs).length
    ) {
      pending.push(write);
      persistQueue();
      void flush();
    }
  }

  return {
    initial,
    save,
    flush,
    stop() {
      stopped = true;
    },
  };
}

export type FamilySync = ReturnType<typeof createFamilySync>;
