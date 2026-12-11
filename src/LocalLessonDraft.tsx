import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { LessonDraftEditor } from "./LessonDraftEditor";
import { localDraftRoute, localModel, maxChapterLength, minChapterLength, type ChapterInput, type LessonDraft, type ModelStatus } from "./lessonDraft";
import { localSite, requestLocal } from "./localLessonClient";

const maxPdfBytes = 12 * 1024 * 1024;

export function LessonStudio() {
  const textId = useId();
  const job = useRef<AbortController | null>(null);
  const [status, setStatus] = useState<ModelStatus>();
  const [busy, setBusy] = useState<"check" | "read" | "generate" | "example">();
  const [text, setText] = useState("");
  const [firstPage, setFirstPage] = useState("1");
  const [pdf, setPdf] = useState<Extract<ChapterInput, { kind: "pdf" }>>();
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<LessonDraft>();
  const [cached, setCached] = useState(false);
  const length = pdf ? pdf.pages.reduce((total, page) => total + page.text.length, 0) : text.trim().length;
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
    setStatus(undefined);
    void run("check", async (signal) => {
      const model = await requestLocal<ModelStatus>(localDraftRoute + "/status", signal);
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
      const result = await extractChapter(file, Number(firstPage), signal);
      if (signal.aborted) return;
      setPdf({ kind: "pdf", name: file.name, pages: result.pages });
      setNote(result.excerpt ? "Loaded an excerpt from the PDF. References use the PDF page numbers." : "PDF loaded. References use the PDF page numbers.");
    });
  }

  function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status?.state !== "ready" || length < minChapterLength || length > maxChapterLength) return;
    void run("generate", async (signal) => {
      const result = await requestLocal<LessonDraft>(localDraftRoute, signal, pdf ?? { kind: "text", text: text.trim() });
      if (!signal.aborted) {
        setCached(false);
        setDraft(result);
        setNote("Lesson draft ready for review.");
      }
    });
  }

  function loadExample() {
    void run("example", async (signal) => {
      const response = await fetch("./demo/photosynthesis-cached.json", { signal });
      if (!response.ok) throw new Error("The cached example could not be loaded.");
      const result: LessonDraft = await response.json();
      if (!signal.aborted) {
        setCached(true);
        setDraft(result);
        setNote("Cached photosynthesis draft loaded.");
      }
    });
  }

  return (
    <section id="lesson-studio" className="workspace lesson-studio" aria-labelledby="studio-title" hidden>
      <p className="section-label">For educators</p>
      <h2 id="studio-title">VaniSign AI Lesson Studio</h2>
      <div className="studio-card">
        <h3>Photosynthesis chapter demo</h3>
        <p>Open a cached Qwen draft or download the source PDF to generate a fresh draft locally.</p>
        <div className="actions compact">
          <button className="button outline" type="button" disabled={!!busy} onClick={loadExample}>Load cached AI draft</button>
          <a className="button outline" href="./demo/photosynthesis.pdf" download>Download chapter PDF</a>
        </div>
      </div>
      {!localSite ? (
        <p>For private AI drafting, run VaniSign locally with <code>npm run dev</code> and open it on localhost.</p>
      ) : (
        <>
          <p>Turn a textbook chapter into editable explanations, vocabulary, bilingual parent notes, questions, and family activities. Ollama processes the text on this device.</p>
          <div className="local-draft-connection">
            <p role="status">{busy === "check" ? "Checking Ollama…" : status?.state === "ready"
              ? `Ollama is connected · ${localModel}`
              : status?.message ?? "Check the local model connection to continue."}</p>
            <button className="button outline" type="button" disabled={!!busy} onClick={check}>Check connection</button>
          </div>
          <form className="local-draft-form" onSubmit={generate} noValidate>
            <label className="studio-field">
              First PDF page
              <input type="number" min="1" step="1" inputMode="numeric" disabled={!!busy}
                value={firstPage} onChange={(event) => setFirstPage(event.target.value)} />
            </label>
            <small>Set the starting page before choosing your PDF.</small>
            <label className="file-label">
              Choose a chapter PDF
              <input type="file" accept="application/pdf,.pdf" disabled={!!busy} onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) read(file);
                event.currentTarget.value = "";
              }} />
            </label>
            {pdf ? (
              <div className="studio-card">
                <strong>{pdf.name}</strong>
                <details>
                  <summary>Read the extracted PDF text</summary>
                  {pdf.pages.map((page) => <div key={page.number}><strong>PDF page {page.number}</strong><p>{page.text}</p></div>)}
                </details>
                <button className="button outline" type="button" disabled={!!busy} onClick={() => {
                  setText(pdf.pages.map((page) => page.text).join("\n\n").slice(0, maxChapterLength));
                  setPdf(undefined);
                  setNote("Editing as pasted text. New references will use paragraph numbers.");
                }}>Edit as pasted text</button>
              </div>
            ) : (
              <>
                <label htmlFor={textId}>Or paste chapter text</label>
                <textarea id={textId} value={text} rows={6} maxLength={maxChapterLength} disabled={!!busy}
                  aria-describedby={`${textId}-length`} onChange={(event) => {
                    setText(event.target.value);
                    setNote("");
                  }} />
              </>
            )}
            <small id={`${textId}-length`}>{length} characters · use {minChapterLength} to {maxChapterLength} characters</small>
            <div className="local-draft-actions">
              <button className="button primary" type="submit" disabled={!!busy || status?.state !== "ready" || length < minChapterLength}>
                {draft ? "Generate replacement draft" : "Generate lesson draft"}
              </button>
              {busy && <button className="button outline" type="button" onClick={() => {
                job.current?.abort();
                job.current = null;
                setBusy(undefined);
                setNote("Cancelled.");
              }}>Cancel</button>}
            </div>
          </form>
        </>
      )}
      <p role="status">{busy === "read" ? "Reading PDF on this device…" : busy === "generate"
        ? "Qwen is drafting concepts, bilingual notes, activities, and questions. This can take a few minutes."
        : busy === "example" ? "Loading cached example…" : note}</p>
      {error && <p className="local-draft-error" role="alert">{error}</p>}
      {draft && <fieldset className="studio-editor" disabled={!!busy}>
        <LessonDraftEditor draft={draft} cached={cached} onChange={setDraft} />
      </fieldset>}
    </section>
  );
}
