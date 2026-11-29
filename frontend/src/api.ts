import { useEffect, useState } from "react";

export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`HTTP ${status}`);
  }
}

export async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, options);
  if (!response.ok) throw new ApiError(response.status);
  return response.status === 204 ? undefined as T : response.json();
}

export function post<T>(path: string, body: unknown): Promise<T> {
  return api(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

type Result<T> = { key: string; data?: T; error?: Error };

export function useApi<T>(path: string | null) {
  const [result, setResult] = useState<Result<T>>();
  const [version, setVersion] = useState(0);
  const key = `${path}:${version}`;
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    api<T>(path, { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setResult({ key, data }); })
      .catch((error: Error) => { if (!controller.signal.aborted) setResult({ key, error }); });
    return () => controller.abort();
  }, [path, key]);
  return { ...(result?.key === key ? result : undefined), reload: () => setVersion(value => value + 1) };
}
