import { getApiBaseUrl } from "@/lib/auth/config";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const incomingUrl = new URL(request.url);
  const target = `${getApiBaseUrl()}/api/v1/pwa/coach/student-leaves${incomingUrl.search}`;
  const headers = new Headers({ Accept: "application/json" });
  const authorization = request.headers.get("authorization");
  const actor = request.headers.get("x-active-actor");
  if (authorization) headers.set("Authorization", authorization);
  if (actor) headers.set("X-Active-Actor", actor);

  const response = await fetch(target, {
    method: "GET",
    headers,
    cache: "no-store",
  });

  return new Response(response.body, {
    status: response.status,
    headers: { "Content-Type": response.headers.get("content-type") || "application/json" },
  });
}
