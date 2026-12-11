import { Buffer } from "node:buffer";
import type { IncomingMessage, ServerResponse } from "node:http";
import { draftFromChapter, LessonError, prepareChapter } from "./lessonStudio.mjs";
import { draftDigestiveRetest } from "./digestiveRetest.mjs";
import { answerParentQuestion } from "./parentCompanion.mjs";
import type { Plugin } from "vite";
import {
  localDraftRoute, localRetestRoute, localCompanionRoute, localModel, maxChapterLength,
  type ModelStatus,
} from "../src/lessonDraft";

const ollama = "http://127.0.0.1:11434";
const maxRequestBytes = maxChapterLength * 6 + 2048;
const loopback = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);

async function ollamaRequest(path: string, signal: AbortSignal, options?: RequestInit) {
  const response = await fetch(ollama + path, { ...options, signal, redirect: "error" });
  if (!response.ok) throw new Error("Ollama returned an error.");
  return response.json();
}

async function checkModel(signal: AbortSignal): Promise<ModelStatus> {
  try {
    const result = await ollamaRequest("/api/tags", AbortSignal.any([signal, AbortSignal.timeout(3500)]));
    if (!Array.isArray(result.models)) throw new Error("Unexpected model list");
    const installed = result.models.some((model: { name?: string; model?: string; remote_host?: string } | null) =>
      model && (model.name === localModel || model.model === localModel) && !model.remote_host);
    if (installed) return { state: "ready" };
    return { state: "missing", message: `Install the model with ollama pull ${localModel}, then check again.` };
  } catch {
    return { state: "offline", message: "Ollama could not be reached. Open the Ollama app or run ollama serve, then check again." };
  }
}

async function readJson(request: IncomingMessage) {
  if (request.headers["content-type"]?.split(";")[0].trim() !== "application/json") {
    throw new LessonError(415, "Send the chapter as JSON.");
  }
  if (Number(request.headers["content-length"]) > maxRequestBytes) {
    throw new LessonError(413, "That chapter is too large. Use a shorter excerpt.");
  }
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > maxRequestBytes) throw new LessonError(413, "That chapter is too large. Use a shorter excerpt.");
    chunks.push(chunk);
  }
  let body;
  try { body = JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw new LessonError(400, "The chapter request was invalid."); }
  return body as unknown;
}

export function localLessonPlugin(): Plugin {
  let generating = false;

  async function handle(request: IncomingMessage, response: ServerResponse, next: () => void) {
    const path = request.url?.split("?")[0];
    if (path !== localDraftRoute && path !== localRetestRoute
      && path !== localCompanionRoute && path !== `${localDraftRoute}/status`) return next();
    const send = (status: number, body: object) => {
      if (response.destroyed) return;
      response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      response.end(JSON.stringify(body));
    };
    const host = request.headers.host ?? "";
    const hostname = host.replace(/:\d+$/, "").toLowerCase();
    const origin = request.headers.origin;
    if (!loopback.has(request.socket.remoteAddress ?? "") || !localHosts.has(hostname)
      || (origin && origin !== `http://${host}` && origin !== `https://${host}`)
      || request.headers["sec-fetch-site"] === "cross-site") {
      return send(403, { message: "Qwen is available on the local VaniSign site." });
    }
    const controller = new AbortController();
    response.once("close", () => controller.abort());
    if (request.method === "GET" && path.endsWith("/status")) {
      return send(200, await checkModel(controller.signal));
    }
    if (request.method !== "POST" || path === `${localDraftRoute}/status`) {
      return send(405, { message: "That operation is unavailable." });
    }
    if (generating) {
      return send(409, { message: "Ollama is busy. Wait for it to finish, then try again." });
    }
    generating = true;
    try {
      const input = await readJson(request);
      const chapter = path === localDraftRoute ? prepareChapter(input) : undefined;
      const model = await checkModel(controller.signal);
      if (model.state !== "ready") throw new LessonError(503, model.message);
      const chat = (body: object, signal: AbortSignal) =>
        ollamaRequest("/api/chat", signal, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      const result = chapter
        ? await draftFromChapter(chapter, controller.signal, chat)
        : path === localRetestRoute
          ? await draftDigestiveRetest(input, controller.signal, chat)
          : await answerParentQuestion(input, controller.signal, chat);
      send(200, result);
    } catch (error) {
      request.resume();
      if (error instanceof LessonError) send(error.status, { message: error.message });
      else send(500, { message: "The local lesson service could not finish the request." });
    } finally {
      generating = false;
    }
  }

  return {
    name: "vanisign-local-lesson",
    configureServer(server) { server.middlewares.use(handle); },
    configurePreviewServer(server) { server.middlewares.use(handle); },
  };
}
