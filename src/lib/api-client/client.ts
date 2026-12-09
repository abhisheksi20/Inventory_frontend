const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiGet(path: string, init?: Pick<RequestInit, "signal">): Promise<unknown> {
  return request(path, init ?? {});
}

export async function apiGetBlob(
  path: string,
  init?: { accept?: string },
): Promise<{ blob: Blob; filename: string | null }> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { Accept: init?.accept ?? "application/pdf" },
    cache: "no-store",
  });
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const error = readError(body);
    throw new ApiError(error.message, response.status, error.code);
  }
  const match = /filename="([^"]+)"/.exec(response.headers.get("Content-Disposition") ?? "");
  return { blob: await response.blob(), filename: match?.[1] ?? null };
}

export async function apiPut(path: string, payload: unknown): Promise<unknown> {
  return request(path, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function apiPost(
  path: string,
  payload: unknown,
  init?: Pick<RequestInit, "signal">,
): Promise<unknown> {
  return request(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    ...init,
  });
}

export async function apiPostForm(path: string, body: FormData): Promise<unknown> {
  return request(path, { method: "POST", body });
}

export function apiUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}

async function request(path: string, init: RequestInit = {}): Promise<unknown> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: { Accept: "application/json", ...init.headers },
    cache: "no-store",
  });

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = readError(body);
    throw new ApiError(error.message, response.status, error.code);
  }
  return body;
}

function readError(body: unknown): { code: string; message: string } {
  if (
    body &&
    typeof body === "object" &&
    "error" in body &&
    body.error &&
    typeof body.error === "object"
  ) {
    const error = body.error as { code?: unknown; message?: unknown };
    return {
      code: typeof error.code === "string" ? error.code : "HTTP_ERROR",
      message: typeof error.message === "string" ? error.message : "Request failed",
    };
  }
  return { code: "HTTP_ERROR", message: "Request failed" };
}
