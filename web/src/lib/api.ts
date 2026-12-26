import { router } from "@inertiajs/svelte";
import type { Package } from "./types";

/** Asks the JSON API for something, and then the page for what changed. Throws with what is wrong. */
async function send(method: string, path: string, body?: unknown): Promise<Response> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    const problem = await response.json().catch(() => null);
    throw new Error(problem?.detail || problem?.title || `The server answered with ${response.status}`);
  }
  await refresh();
  return response;
}

/** Gets what the page shows, without anything moving. */
export function refresh(): Promise<void> {
  return new Promise((resolve) =>
    router.reload({ only: ["packages", "error"], showProgress: false, onFinish: () => resolve() }),
  );
}

/** Adds links, to download to `folder` or one called like the site's, and returns their packages. Nothing is downloaded until `chooseFiles`. */
export async function addLinks(links: string[], folder: string): Promise<Package[]> {
  return (await send("POST", "/downloads", { links, folder })).json();
}

/** Gives a container the links on its page. Its files are there to choose from a bit later. */
export const giveLinks = (id: number, links: string[], name: string) =>
  send("POST", `/downloads/${id}/links`, { links, name });
export const chooseFiles = (id: number, files: number[]) => send("POST", `/downloads/${id}/choose`, { files });
export const checkPackage = (id: number) => send("POST", `/downloads/${id}/check`);
export const removePackage = (id: number) => send("DELETE", `/downloads/${id}`);
export const retryFile = (id: number) => send("POST", `/files/${id}/retry`);
