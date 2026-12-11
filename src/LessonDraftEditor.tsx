import { useState } from "react";
import type { DraftQuestion, LessonDraft, SourcePassage } from "./lessonDraft";
import { islDictionaryHome, retrieveVocabulary, type VocabularyMatch } from "./islVocabulary";

function Field({ label, value, onChange, multiline = false, lang }: {
  label: string; value: string; onChange: (value: string) => void; multiline?: boolean; lang?: string;
}) {
  return (
    <label className="studio-field">
      {label}
      {multiline
        ? <textarea rows={3} value={value} onChange={(event) => onChange(event.target.value)} lang={lang} />
        : <input type="text" value={value} onChange={(event) => onChange(event.target.value)} />}
    </label>
  );
}

function SourceField({ sources, value, onChange }: {
  sources: SourcePassage[]; value: string; onChange: (value: string) => void;
}) {
  const passage = sources.find((item) => item.id === value);
  return (
    <div className="studio-reference">
      <label className="studio-field">
        Textbook reference
        <select value={value} onChange={(event) => onChange(event.target.value)}>
          {sources.map(({ id, locator }) => <option key={id} value={id}>{locator} · {id}</option>)}
        </select>
      </label>
      {passage && <details><summary>Read source passage</summary><blockquote>{passage.excerpt}</blockquote></details>}
    </div>
  );
}

function replaceAt<T>(items: T[], index: number, value: T) {
  return items.map((item, position) => position === index ? value : item);
}

function QuestionFields({ label, value, onChange }: {
  label: string; value: DraftQuestion; onChange: (value: DraftQuestion) => void;
}) {
  return (
    <fieldset className="studio-card">
      <legend>{label}</legend>
      <Field label="Question" value={value.question} onChange={(question) => onChange({ ...value, question })} />
      {value.choices.map((choice, index) => (
        <Field key={index} label={`Choice ${index + 1}`} value={choice}
          onChange={(text) => onChange({ ...value, choices: replaceAt(value.choices, index, text) })} />
      ))}
      <label className="studio-field">
        Correct answer
        <select value={value.correctChoice} onChange={(event) => onChange({ ...value, correctChoice: Number(event.target.value) })}>
          {value.choices.map((choice, index) => <option key={index} value={index}>Choice {index + 1} · {choice}</option>)}
        </select>
      </label>
      <Field label="Answer explanation" multiline value={value.explanation}
        onChange={(explanation) => onChange({ ...value, explanation })} />
    </fieldset>
  );
}

export function VocabularySource({ match }: { match: VocabularyMatch }) {
  const exact = match.status === "exact";
  const results = exact ? [match] : match.candidates;
  return (
    <div className="studio-vocabulary">
      <strong>{exact ? "Exact ISLRTC match" : "No verified sign yet"}</strong>
      {!exact && results.length > 0 && <p>Similar entries for educator review</p>}
      {results.length > 0 && <ul>
        {results.map(({ entry, score }) => (
          <li key={entry.term}>
            <strong>{entry.term}</strong>
            <span className="studio-match-score">{exact ? "Exact · 100%" : `TF-IDF · ${Math.round(score * 100)}%`}</span>
            <p>{entry.meaning}</p>
            {exact && entry.source.kind === "learning video" && (
              <SignVideo key={entry.source.url} url={entry.source.url} title={entry.source.headword} />
            )}
            <a href={entry.source.url} target="_blank" rel="noreferrer">
              {entry.source.kind === "dictionary index"
                ? `Find “${entry.source.headword}” in the ISLRTC dictionary index`
                : entry.source.kind === "learning video"
                  ? `Open “${entry.source.headword}” on ISLRTC’s YouTube channel`
                  : `Open “${entry.source.headword}” · ISLRTC dictionary entry`}
            </a>
            {exact && entry.source.kind !== "learning video" && <p>No verified video for inline playback. See the ISLRTC source.</p>}
          </li>
        ))}
      </ul>}
      {!exact && <a href={islDictionaryHome} target="_blank" rel="noreferrer">Search the official ISLRTC dictionary</a>}
    </div>
  );
}

function SignVideo({ url, title }: { url: string; title: string }) {
  const [open, setOpen] = useState(false);
  const source = new URL(url);
  const id = source.searchParams.get("v");
  if (source.origin !== "https://www.youtube.com" || source.pathname !== "/watch"
    || !id || !/^[A-Za-z0-9_-]{11}$/.test(id)) return null;
  return (
    <details className="studio-sign-video" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>Watch ISLRTC video in Studio</summary>
      {open && <iframe
        title={`ISLRTC video for ${title}`}
        src={`https://www.youtube-nocookie.com/embed/${id}?playsinline=1`}
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />}
      <p>If playback is unavailable here, use the ISLRTC source link below.</p>
    </details>
  );
}

function downloadDraft(json: string) {
  const link = document.createElement("a");
  const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  link.href = url;
  link.download = "vanisign-unreviewed-lesson.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function LessonDraftEditor({ draft, cached = false, onChange }: {
  draft: LessonDraft; cached?: boolean; onChange: (draft: LessonDraft) => void;
}) {
  const patch = (change: Partial<LessonDraft>) => onChange({ ...draft, ...change });
  const islVocabulary = draft.vocabulary.map(({ term }) => ({ term, ...retrieveVocabulary(term) }));
  const json = JSON.stringify({ ...draft, ...(cached && { generation: "cached-qwen-example" }), islVocabulary }, null, 2);
  return (
    <section className="local-draft-result" aria-label="Unreviewed lesson draft">
      <div className="studio-result-heading">
        <div>
          <p className="section-label">{cached ? "Cached AI example · Unreviewed draft" : "Unreviewed draft"}</p>
          <h3>Review and edit</h3>
        </div>
        <button type="button" className="button outline" onClick={() => downloadDraft(json)}>Download draft JSON</button>
      </div>
      <p>Source · {draft.sourceName}</p>
      {cached && <p>This example was generated earlier from the photosynthesis PDF. Loading it runs no inference.</p>}
      <p>Compare each section with its source passage before sharing. Your edits stay in the draft.</p>
      <details className="studio-section" open>
        <summary>Lesson overview and concepts</summary>
        <div className="studio-card">
          <Field label="Lesson title" value={draft.title} onChange={(title) => patch({ title })} />
          <Field label="Summary" multiline value={draft.summary} onChange={(summary) => patch({ summary })} />
          <SourceField sources={draft.sources} value={draft.source} onChange={(source) => patch({ source })} />
        </div>
        {draft.concepts.map((item, index) => {
          const update = (change: Partial<typeof item>) => patch({ concepts: replaceAt(draft.concepts, index, { ...item, ...change }) });
          return <fieldset className="studio-card" key={index}>
            <legend>Concept {index + 1}</legend>
            <Field label="Concept title" value={item.title} onChange={(title) => update({ title })} />
            <Field label="Simple explanation" multiline value={item.explanation} onChange={(explanation) => update({ explanation })} />
            <SourceField sources={draft.sources} value={item.source} onChange={(source) => update({ source })} />
          </fieldset>;
        })}
      </details>
      <details className="studio-section">
        <summary>Important vocabulary and ISL sources</summary>
        <p>Exact matches use curated ISLRTC entries. TF-IDF scores measure text similarity. Review related entries before using a sign.</p>
        {draft.vocabulary.map((item, index) => {
          const update = (change: Partial<typeof item>) => patch({ vocabulary: replaceAt(draft.vocabulary, index, { ...item, ...change }) });
          return <fieldset className="studio-card" key={index}>
            <legend>Vocabulary {index + 1}</legend>
            <Field label="Term" value={item.term} onChange={(term) => update({ term })} />
            <Field label="Draft meaning" multiline value={item.meaning} onChange={(meaning) => update({ meaning })} />
            <SourceField sources={draft.sources} value={item.source} onChange={(source) => update({ source })} />
            <VocabularySource match={islVocabulary[index]} />
          </fieldset>;
        })}
      </details>
      <details className="studio-section">
        <summary>Hindi and English parent notes</summary>
        {(["english", "hindi"] as const).map((language) => {
          const item = draft.parentNotes[language];
          const update = (change: Partial<typeof item>) => patch({ parentNotes: { ...draft.parentNotes, [language]: { ...item, ...change } } });
          return <div className="studio-card" key={language}>
            {language === "hindi" && draft.parentNotes.hindi.needsTranslation && (
              <p>Hindi translation needs editing. Use this reading prompt and the source passage to write a chapter-specific note.</p>
            )}
            <Field label={language === "hindi" ? "Hindi parent note" : "English parent note"} multiline
              lang={language === "hindi" ? "hi" : "en"} value={item.text}
              onChange={(text) => update(language === "hindi" ? { text, needsTranslation: undefined } : { text })} />
            <SourceField sources={draft.sources} value={item.source} onChange={(source) => update({ source })} />
          </div>;
        })}
      </details>
      <details className="studio-section">
        <summary>Quizzes and retests</summary>
        {draft.assessments.map((item, index) => {
          const update = (change: Partial<typeof item>) => patch({ assessments: replaceAt(draft.assessments, index, { ...item, ...change }) });
          return <section className="studio-card" key={index}>
            <h4>Assessment {index + 1}</h4>
            <div className="studio-questions">
              <QuestionFields label="Quiz" value={item.quiz} onChange={(quiz) => update({ quiz })} />
              <QuestionFields label="Retest" value={item.retest} onChange={(retest) => update({ retest })} />
            </div>
            <SourceField sources={draft.sources} value={item.source} onChange={(source) => update({ source })} />
          </section>;
        })}
      </details>
      <details className="studio-section">
        <summary>Together Mode activities</summary>
        {draft.activities.map((item, index) => {
          const update = (change: Partial<typeof item>) => patch({ activities: replaceAt(draft.activities, index, { ...item, ...change }) });
          return <fieldset className="studio-card" key={index}>
            <legend>Activity {index + 1}</legend>
            <Field label="Activity title" value={item.title} onChange={(title) => update({ title })} />
            <Field label="Instructions for child and caregiver" multiline value={item.instructions} onChange={(instructions) => update({ instructions })} />
            <SourceField sources={draft.sources} value={item.source} onChange={(source) => update({ source })} />
          </fieldset>;
        })}
      </details>
      <details className="studio-section">
        <summary>View draft JSON</summary>
        <pre>{json}</pre>
      </details>
    </section>
  );
}
