import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { localDraftRoute, localModel, maxChapterLength, minChapterLength, type LessonDraft, type ModelStatus } from "./lessonDraft";

const localSite = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
const maxPdfBytes = 12 * 1024 * 1024;

async function requestLocal<T>(path: string, signal: AbortSignal, text?: string): Promise<T> {
  const response = await fetch(localDraftRoute + path, {
    signal,
    redirect: "error",
    ...(text === undefined ? {} : {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    }),
  });
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("The local lesson service is unavailable. Start VaniSign with npm run dev or npm run preview.");
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "The local request failed. Try again.");
  return result;
}

function DraftResult({ draft }: { draft: LessonDraft }) {
  return (
    <section className="local-draft-result" aria-label="Generated lesson draft">
      <p className="section-label">Draft for review</p>
      <h3>{draft.title}</h3>
      <p>{draft.summary}</p>
      <h4>Key concepts</h4>
      <ul>{draft.concepts.map((concept, index) => (
        <li key={index}><strong>{concept.title}</strong> — {concept.explanation}</li>
      ))}</ul>
      <h4>Practice questions</h4>
      <ol>{draft.questions.map((item, index) => (
        <li key={index}>
          <strong>{item.question}</strong>
          <ul>{item.choices.map((choice, i) => <li key={i}>{choice}</li>)}</ul>
          <details>
            <summary>Show answer</summary>
            <p><strong>{item.choices[item.correctChoice]}</strong> — {item.explanation}</p>
          </details>
        </li>
      ))}</ol>
      <details>
        <summary>View generated JSON</summary>
        <pre>{JSON.stringify(draft, null, 2)}</pre>
      </details>
    </section>
  );
}

export function LocalLessonDraft() {
  const textId = useId();
  const job = useRef<AbortController | null>(null);
  const checked = useRef(false);
  const [status, setStatus] = useState<ModelStatus>();
  const [busy, setBusy] = useState<"check" | "read" | "generate">();
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<LessonDraft>();
  const length = text.trim().length;
  useEffect(() => () => job.current?.abort(), []);

  async function run(phase: NonNullable<typeof busy>, work: (signal: AbortSignal) => Promise<void>) {
    if (job.current) return;
    const controller = new AbortController();
    job.current = controller;
    setBusy(phase);
    setError("");
    try {
      await work(controller.signal);
    } catch (reason) {
      if (!controller.signal.aborted) {
        setError(reason instanceof Error ? reason.message : "Something went wrong. Try again.");
      }
    } finally {
      if (job.current === controller) {
        job.current = null;
        setBusy(undefined);
      }
    }
  }

  function check() {
    checked.current = true;
    setStatus(undefined);
    void run("check", async (signal) => {
      const model = await requestLocal<ModelStatus>("/status", signal);
      if (!signal.aborted) setStatus(model);
    });
  }

  function read(file: File) {
    setNote("");
    if (!file.name.toLowerCase().endsWith(".pdf") || !file.size || file.size > maxPdfBytes) {
      setError("Choose a non-empty PDF no larger than 12 MB.");
      return;
    }
    void run("read", async (signal) => {
      const { extractChapter } = await import("./chapterPdf");
      const result = await extractChapter(file, signal);
      if (signal.aborted) return;
      setText(result.text);
      setDraft(undefined);
      setNote(result.excerpt ? "Loaded an excerpt from the PDF. Review or replace the text below." : "PDF text loaded. Review or edit it before generating.");
    });
  }

  function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status?.state !== "ready" || length < minChapterLength || length > maxChapterLength) return;
    setDraft(undefined);
    void run("generate", async (signal) => {
      const result = await requestLocal<LessonDraft>("", signal, text.trim());
      if (!signal.aborted) setDraft(result);
    });
  }

  return (
    <details className="local-draft" onToggle={(event) => {
      if (event.currentTarget.open && localSite && !checked.current) check();
    }}>
      <summary>Draft a lesson from a chapter</summary>
      {!localSite ? (
        <p>For private AI drafting, run VaniSign locally with <code>npm run dev</code> and open it on localhost.</p>
      ) : (
        <>
          <p>Use a chapter PDF or paste an excerpt. Ollama processes the text on this device. Review drafts for accuracy before sharing them with learners.</p>
          <div className="local-draft-connection">
            <p role="status">{busy === "check" ? "Checking Ollama…" : status?.state === "ready"
              ? `Ollama is connected · ${localModel}`
              : status?.message ?? "Check the local model connection to continue."}</p>
            <button className="button outline" type="button" disabled={!!busy} onClick={check}>Check connection</button>
          </div>
          <form className="local-draft-form" onSubmit={generate}>
            <label className="file-label">
              Choose a chapter PDF
              <input type="file" accept="application/pdf,.pdf" disabled={!!busy} onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) read(file);
                event.currentTarget.value = "";
              }} />
            </label>
            <label htmlFor={textId}>Chapter text</label>
            <textarea id={textId} value={text} rows={6} maxLength={maxChapterLength} disabled={!!busy}
              aria-describedby={`${textId}-length`}
              onChange={(event) => {
                setText(event.target.value);
                setNote("");
                setDraft(undefined);
              }} />
            <small id={`${textId}-length`}>{length} characters · use {minChapterLength} to {maxChapterLength} characters</small>
            <div className="local-draft-actions">
              <button className="button primary" type="submit" disabled={!!busy || status?.state !== "ready" || length < minChapterLength}>
                Generate lesson draft
              </button>
              {busy && <button className="button outline" type="button" onClick={() => {
                job.current?.abort();
                job.current = null;
                setBusy(undefined);
                setNote("Cancelled.");
              }}>Cancel</button>}
            </div>
          </form>
          <p role="status">{busy === "read" ? "Reading PDF on this device…" : busy === "generate"
            ? "Qwen is generating your draft. The first run may take longer." : draft ? "Lesson draft ready for review." : note}</p>
          {error && <p className="local-draft-error" role="alert">{error}</p>}
          {draft && <DraftResult draft={draft} />}
        </>
      )}
    </details>
  );
}
