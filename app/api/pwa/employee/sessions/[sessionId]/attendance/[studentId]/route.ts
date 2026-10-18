import { getApiBaseUrl } from "@/lib/auth/config";

export const dynamic = "force-dynamic";

async function proxyEmployeeStudentAttendance(
  request: Request,
  sessionId: string,
  studentId: string,
) {
  const target = `${getApiBaseUrl()}/api/v1/pwa/employee/sessions/${encodeURIComponent(sessionId)}/attendance/${encodeURIComponent(studentId)}`;
  const headers = new Headers();
  const authorization = request.headers.get("authorization");
  const actor = request.headers.get("x-active-actor") || "employee";
  if (authorization) headers.set("Authorization", authorization);
  headers.set("X-Active-Actor", actor);
  headers.set("Accept", "application/json");
  headers.set("Content-Type", "application/json");

  // Backend Laravel hanya mendukung PATCH untuk update attendance siswa
  const method = request.method === "PUT" || request.method === "POST" ? "PATCH" : request.method;

  const response = await fetch(target, {
    method,
    headers,
    body: await request.text(),
    cache: "no-store",
  });

  return new Response(response.body, {
    status: response.status,
    headers: { "Content-Type": response.headers.get("content-type") || "application/json" },
  });
}

export async function PATCH(request: Request, context: { params: Promise<{ sessionId: string; studentId: string }> }) {
  const { sessionId, studentId } = await context.params;
  return proxyEmployeeStudentAttendance(request, sessionId, studentId);
}

export async function PUT(request: Request, context: { params: Promise<{ sessionId: string; studentId: string }> }) {
  const { sessionId, studentId } = await context.params;
  return proxyEmployeeStudentAttendance(request, sessionId, studentId);
}

export async function POST(request: Request, context: { params: Promise<{ sessionId: string; studentId: string }> }) {
  const { sessionId, studentId } = await context.params;
  return proxyEmployeeStudentAttendance(request, sessionId, studentId);
}
