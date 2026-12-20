// __tests__/helpers/request.ts
import type { Session } from "@/lib/auth";

const ORIGIN = "http://localhost";

export function buildSession(overrides: Partial<Session["user"]> = {}): Session {
  return { user: { id: "user-1", role: "member", ...overrides } };
}

export function jsonRequest(path: string, method: string, body?: unknown): Request {
  return new Request(`${ORIGIN}${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export function rawRequest(path: string, method: string, body: string): Request {
  return new Request(`${ORIGIN}${path}`, { method, body });
}

export function getRequest(path: string): Request {
  return new Request(`${ORIGIN}${path}`);
}

export function routeContext(id: string): { params: Promise<{ id: string }> } {
  return { params: Promise.resolve({ id }) };
}
