import { useEffect, useRef, useState, type FormEvent } from "react";
import { VocabularySource } from "./LessonDraftEditor";
import { retrieveVocabulary } from "./islVocabulary";
import { concepts } from "./lessonContent";
import { localCompanionRoute, type CompanionAnswer } from "./lessonDraft";
import { localSite, requestLocal } from "./localLessonClient";

export function ParentCompanion({ needsPractice }: { needsPractice: string[] }) {
  const [focus, setFocus] = useState("");
  const [question, setQuestion] = useState("");
  const [language, setLanguage] = useState("auto");
  const [term, setTerm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reply, setReply] = useState<(CompanionAnswer & { conceptId: string; language: string })>();
  const active = useRef<AbortController>(null);
  useEffect(() => () => active.current?.abort(), []);

  const concept = concepts.find(({ id }) => id === (focus || needsPractice[0])) ?? concepts[0];
  const replyLanguage = language === "auto"
    ? (/\p{Script=Devanagari}/u.test(question) ? "hi" : "en")
    : language;
  const vocabulary = term.trim() || concept.words[0];
  const hindi = replyLanguage === "hi";

  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!localSite || active.current || !question.trim()) return;
    const job = new AbortController();
    active.current = job;
    setFocus(concept.id);
    setBusy(true);
    setError("");
    setReply(undefined);
    try {
      const result = await requestLocal<CompanionAnswer>(localCompanionRoute,
        AbortSignal.any([job.signal, AbortSignal.timeout(51_000)]),
        { question: question.trim(), conceptId: concept.id, language: replyLanguage });
      if (!job.signal.aborted) setReply({ ...result, conceptId: concept.id, language: replyLanguage });
    } catch (reason) {
      if (!job.signal.aborted) {
        setError(reason instanceof Error && reason.name !== "TimeoutError"
          ? reason.message : "Qwen took too long. Try again.");
      }
    } finally {
      if (!job.signal.aborted) {
        active.current = null;
        setBusy(false);
      }
    }
  }

  return (
    <section className="studio-card parent-companion" aria-labelledby="companion-title">
      <h3 id="companion-title">AI Parent Companion</h3>
      <p>Ask about the digestive-system lesson in English or Hindi, find ISL vocabulary, and practise together.</p>
      <label className="studio-field">
        Concept to practise
        <select value={concept.id} disabled={busy} onChange={(event) => {
          setFocus(event.target.value);
          setReply(undefined);
          setError("");
        }}>
          {concepts.map(({ id, title }) => (
            <option value={id} key={id}>{title}{needsPractice.includes(id) ? " · Needs practice" : ""}</option>
          ))}
        </select>
      </label>
      <details>
        <summary>Read the lesson note and try an activity</summary>
        <p>{concept.text}</p>
        <p lang="hi">{concept.hi}</p>
        <p>Find {concept.title.toLowerCase()} on the diagram together. Take turns pointing to it and explaining its job.</p>
        <p lang="hi">चित्र में इस अंग को साथ मिलकर ढूँढ़ें। बारी-बारी से उस पर उँगली रखें और उसका काम समझाएँ।</p>
        <a href="#together">Open Together Mode</a>
      </details>
      {localSite ? (
        <form className="local-draft-form" onSubmit={ask}>
          <label className="studio-field">
            Your question / आपका सवाल
            <textarea value={question} maxLength={400} rows={2} disabled={busy}
              onChange={(event) => setQuestion(event.target.value)} />
          </label>
          <label className="studio-field">
            Reply language
            <select value={language} disabled={busy} onChange={(event) => setLanguage(event.target.value)}>
              <option value="auto">Match my question</option>
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
            </select>
          </label>
          <div><button className="button primary" type="submit" disabled={busy || !question.trim()}>Ask Qwen</button></div>
          <p role="status">{busy ? "Qwen is preparing a reply on this device…" : reply && "Reply ready."}</p>
        </form>
      ) : <p>To ask Qwen, open VaniSign on localhost with Ollama running.</p>}
      {error && <div role="alert">
        <p>{error}</p>
        <p lang={replyLanguage}>{hindi ? concept.hi : concept.text}</p>
        <a href="#together">Try Together Mode</a>
      </div>}
      {reply?.conceptId === concept.id && (
        <div className="studio-card" lang={reply.language}>
          <p>{reply.language === "hi" ? "स्थानीय Qwen का जवाब" : "Local Qwen reply"}</p>
          <p>{reply.answer}</p>
          <p><strong>{reply.language === "hi" ? "पाठ से" : "From the lesson"}</strong></p>
          <p>{reply.language === "hi" ? concept.hi : concept.text}</p>
          <p><strong>{reply.language === "hi" ? "साथ करने की गतिविधि" : "Family activity"}</strong></p>
          <p>{reply.activity}</p>
        </div>
      )}
      <label className="studio-field">
        Look up ISL vocabulary
        <input value={term} placeholder={concept.words[0]} maxLength={80}
          onChange={(event) => setTerm(event.target.value)} />
      </label>
      <VocabularySource match={retrieveVocabulary(vocabulary)} />
    </section>
  );
}
