import { getApiBaseUrl } from "@/lib/auth/config";

export const dynamic = "force-dynamic";

async function proxyEmployeeLeaveRequestDetail(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const target = `${getApiBaseUrl()}/api/v1/pwa/employee/leave-requests/${id}`;
  const headers = new Headers({ Accept: "application/json" });
  const authorization = request.headers.get("authorization");
  const actor = request.headers.get("x-active-actor");
  const contentType = request.headers.get("content-type");
  const idempotencyKey = request.headers.get("idempotency-key");
  if (authorization) headers.set("Authorization", authorization);
  if (actor) headers.set("X-Active-Actor", actor);
  if (contentType) headers.set("Content-Type", contentType);
  if (idempotencyKey) headers.set("Idempotency-Key", idempotencyKey);

  const response = await fetch(target, {
    method: request.method,
    headers,
    body: request.method === "GET" || request.method === "DELETE" ? undefined : await request.arrayBuffer(),
    cache: "no-store",
  });

  return new Response(response.body, {
    status: response.status,
    headers: { "Content-Type": response.headers.get("content-type") || "application/json" },
  });
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return proxyEmployeeLeaveRequestDetail(request, context);
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  return proxyEmployeeLeaveRequestDetail(request, context);
}
