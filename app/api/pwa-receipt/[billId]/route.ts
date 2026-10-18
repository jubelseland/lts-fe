import { getApiBaseUrl } from "@/lib/auth/config";

export const dynamic = "force-dynamic";

function isUsableBillId(value?: string) {
  const id = value?.trim() ?? "";
  return Boolean(id) && id !== "undefined" && id !== "null";
}

export async function GET(
  request: Request,
  context: { params: Promise<{ billId: string }> },
) {
  const { billId } = await context.params;
  if (!isUsableBillId(billId)) {
    return new Response("Missing bill id", { status: 400 });
  }

  const target = `${getApiBaseUrl()}/api/v1/pwa/student/bills/${encodeURIComponent(billId)}/receipt.pdf`;
  const headers = new Headers({
    Accept: "application/pdf,application/octet-stream",
  });
  const authorization = request.headers.get("authorization");
  const actor = request.headers.get("x-active-actor");
  if (authorization) headers.set("Authorization", authorization);
  if (actor) headers.set("X-Active-Actor", actor);

  let response: Response;
  try {
    response = await fetch(target, {
      method: "GET",
      headers,
      cache: "no-store",
    });
  } catch {
    return new Response("Kwitansi gagal diunduh.", { status: 502 });
  }

  if (!response.ok) {
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      return new Response(response.body, {
        status: response.status,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response("Kwitansi gagal diunduh.", { status: response.status });
  }

  const contentType = response.headers.get("content-type") || "application/pdf";
  if (contentType.includes("application/json") || contentType.includes("text/html")) {
    return new Response("Server tidak mengirimkan berkas PDF kwitansi yang valid.", {
      status: 502,
    });
  }

  return new Response(response.body, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition":
        response.headers.get("content-disposition") ||
        `attachment; filename="kwitansi-${billId}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
