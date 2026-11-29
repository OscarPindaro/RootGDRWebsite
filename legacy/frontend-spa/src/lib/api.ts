import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Tailwind-class-aware class merge for the page layer. CSS-module classes
 * pass through untouched. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** POST a JSON body and parse the JSON detail on HTTP errors, so callers
 * display the server's message (the same text the htmx pages show).
 * Auth cookies are HttpOnly and sent by the browser; the token body of the
 * response is ignored on purpose. */
export async function postJson<T>(
  url: string,
  body: unknown,
  method: "POST" | "PATCH" = "POST",
): Promise<T> {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    let detail = `Errore ${response.status}`;
    try {
      const payload = (await response.json()) as { detail?: string };
      if (typeof payload.detail === "string" && payload.detail) {
        detail = payload.detail;
      }
    } catch {
      // keep the status fallback
    }
    throw new ApiError(detail, response.status);
  }
  return (await response.json()) as T;
}

export async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new ApiError(`Errore ${response.status}`, response.status);
  }
  return (await response.json()) as T;
}

export class ApiError extends Error {
  readonly status: number;

  constructor(detail: string, status: number) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
  }
}
