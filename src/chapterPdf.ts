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
    const pages: { number: number; text: string }[] = [];
    let length = 0;
    let excerpt = false;
    let pageCount = 0;
    while (pageCount < Math.min(maxPdfPages, pdf.numPages) && length < maxChapterLength) {
      signal.throwIfAborted();
      const page = await pdf.getPage(++pageCount);
      const content = await page.getTextContent();
      const pageText = content.items.map((item) => "str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "").join("").trim();
      const text = pageText.slice(0, maxChapterLength - length).trim();
      if (text) pages.push({ number: pageCount, text });
      length += text.length;
      excerpt ||= text.length < pageText.length;
    }
    if (length < minChapterLength) {
      throw new Error("There is too little selectable text in this PDF. Paste the chapter text below or choose a text-based PDF.");
    }
    return { pages, excerpt: excerpt || pageCount < pdf.numPages };
  } finally {
    signal.removeEventListener("abort", cancel);
    if (!signal.aborted) await task.destroy();
  }
}
