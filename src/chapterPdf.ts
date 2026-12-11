import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { maxChapterLength, minChapterLength } from "./lessonDraft";

GlobalWorkerOptions.workerSrc = workerUrl;
const maxPdfPages = 24;

export async function extractChapter(file: File, firstPage: number, signal: AbortSignal) {
  const data = await file.arrayBuffer();
  signal.throwIfAborted();
  const task = getDocument({ data, enableXfa: false });
  const cancel = () => { void task.destroy().catch(() => {}); };
  signal.addEventListener("abort", cancel, { once: true });
  try {
    const pdf = await task.promise;
    if (!Number.isSafeInteger(firstPage) || firstPage < 1 || firstPage > pdf.numPages) {
      throw new Error(`Choose a starting page from 1 to ${pdf.numPages} for this PDF.`);
    }
    const pages: { number: number; text: string }[] = [];
    let length = 0;
    let excerpt = false;
    let pageNumber = firstPage;
    const lastPage = Math.min(firstPage + maxPdfPages - 1, pdf.numPages);
    while (pageNumber <= lastPage && length < maxChapterLength) {
      signal.throwIfAborted();
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const pageText = content.items.map((item) => "str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "").join("").trim();
      const text = pageText.slice(0, maxChapterLength - length).trim();
      if (text) pages.push({ number: pageNumber, text });
      length += text.length;
      excerpt ||= text.length < pageText.length;
      pageNumber++;
    }
    if (length < minChapterLength) {
      throw new Error("There is too little selectable text in this PDF. Paste the chapter text below or choose a text-based PDF.");
    }
    return { pages, excerpt: excerpt || firstPage > 1 || pageNumber <= pdf.numPages };
  } finally {
    signal.removeEventListener("abort", cancel);
    if (!signal.aborted) await task.destroy();
  }
}
