import { getApiBaseUrl } from "@/lib/auth/config";

export const dynamic = "force-dynamic";

async function proxyEmployeeLeaveDetail(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const target = `${getApiBaseUrl()}/api/v1/pwa/employee/leaves/${id}`;
  const headers = new Headers({ Accept: "application/json" });
  const authorization = request.headers.get("authorization");
  const actor = request.headers.get("x-active-actor") || "employee";
  const contentType = request.headers.get("content-type");
  if (authorization) headers.set("Authorization", authorization);
  headers.set("X-Active-Actor", actor);
  if (contentType) headers.set("Content-Type", contentType);

  try {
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
  } catch (error: any) {
    return new Response(
      JSON.stringify({ success: false, message: error?.message || "Internal server error" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return proxyEmployeeLeaveDetail(request, context);
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return proxyEmployeeLeaveDetail(request, context);
}
