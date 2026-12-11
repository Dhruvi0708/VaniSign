export const localSite = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);

export async function requestLocal<T>(route: string, signal: AbortSignal, body?: object): Promise<T> {
  const response = await fetch(route, {
    signal,
    redirect: "error",
    ...(body === undefined ? {} : {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("The local lesson service is unavailable. Start VaniSign with npm run dev or npm run preview.");
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "The local request failed. Try again.");
  return result;
}
