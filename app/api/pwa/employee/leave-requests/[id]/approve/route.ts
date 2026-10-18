import { getApiBaseUrl } from "@/lib/auth/config";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const target = `${getApiBaseUrl()}/api/v1/pwa/employee/leave-requests/${id}/approve`;
  const headers = new Headers({
    Accept: "application/json",
    "Content-Type": "application/json",
  });

  const authorization = request.headers.get("authorization");
  const actor = request.headers.get("x-active-actor") || "employee";
  if (authorization) headers.set("Authorization", authorization);
  headers.set("X-Active-Actor", actor);

  const bodyBuffer = await request.arrayBuffer();
  const response = await fetch(target, {
    method: "POST",
    headers,
    body: bodyBuffer.byteLength > 0 ? bodyBuffer : undefined,
    cache: "no-store",
  });

  return new Response(response.body, {
    status: response.status,
    headers: { "Content-Type": response.headers.get("content-type") || "application/json" },
  });
}
