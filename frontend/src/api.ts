import { useEffect, useState } from "react";

export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`HTTP ${status}`);
  }
}

export async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, options);
  if (!response.ok) throw new ApiError(response.status);
  const payload = await response.text();
  return payload ? JSON.parse(payload) as T : undefined as T;
}

export function post<T>(path: string, body: unknown): Promise<T> {
  return api(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

type Result<T> = { key: string; path: string; data?: T; error?: Error };

export function useApi<T>(path: string | null) {
  const [result, setResult] = useState<Result<T>>();
  const [version, setVersion] = useState(0);
  const key = `${path}:${version}`;
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    api<T>(path, { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setResult({ key, path, data }); })
      .catch((error: Error) => { if (!controller.signal.aborted) setResult({ key, path, error }); });
    return () => controller.abort();
  }, [path, key]);
  return {
    data: result?.path === path ? result.data : undefined,
    error: result?.key === key ? result.error : undefined,
    reload: () => setVersion(value => value + 1),
  };
}
