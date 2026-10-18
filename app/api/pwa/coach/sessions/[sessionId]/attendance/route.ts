import { getApiBaseUrl } from "@/lib/auth/config";

export const dynamic = "force-dynamic";

async function proxyAttendance(request: Request, sessionId: string) {
  const target = `${getApiBaseUrl()}/api/v1/pwa/coach/sessions/${encodeURIComponent(sessionId)}/attendance`;
  const headers = new Headers();
  const authorization = request.headers.get("authorization");
  const actor = request.headers.get("x-active-actor");
  if (authorization) headers.set("Authorization", authorization);
  if (actor) headers.set("X-Active-Actor", actor);
  headers.set("Accept", "application/json");
  if (request.method !== "GET") headers.set("Content-Type", "application/json");

  const response = await fetch(target, {
    method: request.method,
    headers,
    body: request.method === "GET" ? undefined : await request.text(),
    cache: "no-store",
  });

  return new Response(response.body, {
    status: response.status,
    headers: { "Content-Type": response.headers.get("content-type") || "application/json" },
  });
}

export async function GET(request: Request, context: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await context.params;
  return proxyAttendance(request, sessionId);
}
