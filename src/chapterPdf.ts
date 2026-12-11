import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { maxChapterLength, minChapterLength } from "./lessonDraft";

GlobalWorkerOptions.workerSrc = workerUrl;
const maxPdfPages = 24;

export async function extractChapter(file: File, signal: AbortSignal) {
  const data = await file.arrayBuffer();
  signal.throwIfAborted();
  const task = getDocument({ data, enableXfa: false });
  const cancel = () => { void task.destroy().catch(() => {}); };
  signal.addEventListener("abort", cancel, { once: true });
  try {
    const pdf = await task.promise;
    let text = "";
    let pageCount = 0;
    while (pageCount < Math.min(maxPdfPages, pdf.numPages) && text.length <= maxChapterLength) {
      signal.throwIfAborted();
      const page = await pdf.getPage(++pageCount);
      const content = await page.getTextContent();
      const pageText = content.items.map((item) => "str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "").join("");
      text += pageText.trim() + "\n\n";
    }
    text = text.trim();
    if (text.length < minChapterLength) {
      throw new Error("There is too little selectable text in this PDF. Paste the chapter text below or choose a text-based PDF.");
    }
    return { text: text.slice(0, maxChapterLength).trim(), excerpt: text.length > maxChapterLength || pageCount < pdf.numPages };
  } finally {
    signal.removeEventListener("abort", cancel);
    if (!signal.aborted) await task.destroy();
  }
}
