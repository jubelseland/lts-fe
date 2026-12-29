import { getApiBaseUrl } from "@/lib/auth/config";
import { unwrapMediaUrl } from "@/lib/media/pwa-media";

function isAllowedRemoteUrl(target: URL, apiOrigin: string) {
  if (target.origin === apiOrigin) return true;
  return (
    target.hostname.endsWith(".r2.cloudflarestorage.com") ||
    target.hostname.endsWith(".r2.dev") ||
    target.hostname === "media.jubelse.com" ||
    target.hostname.includes("cloudflarestorage.com") ||
    target.hostname.includes("amazonaws.com") ||
    target.hostname.includes("digitaloceanspaces.com") ||
    target.hostname === "localhost" ||
    target.hostname === "127.0.0.1" ||
    target.pathname.includes("/storage/") ||
    target.pathname.includes("/uploads/") ||
    target.pathname.includes("/certificates/") ||
    target.pathname.includes("/students/") ||
    target.pathname.includes("/reports/") ||
    target.pathname.includes("/documents/")
  );
}

function inferContentType(url: URL) {
  const pathname = url.pathname.toLowerCase();
  if (pathname.endsWith(".pdf")) return "application/pdf";
  if (pathname.endsWith(".png")) return "image/png";
  if (pathname.endsWith(".jpg") || pathname.endsWith(".jpeg")) return "image/jpeg";
  if (pathname.endsWith(".webp")) return "image/webp";
  if (pathname.endsWith(".gif")) return "image/gif";
  if (pathname.endsWith(".svg")) return "image/svg+xml";
  if (pathname.endsWith(".heic") || pathname.endsWith(".heif")) return "image/heic";
  if (pathname.endsWith(".doc")) return "application/msword";
  if (pathname.endsWith(".docx")) {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  return "";
}

function looksLikePdf(bytes: Uint8Array) {
  return bytes.length >= 4
    && bytes[0] === 0x25
    && bytes[1] === 0x50
    && bytes[2] === 0x44
    && bytes[3] === 0x46;
}

function looksLikePng(bytes: Uint8Array) {
  return bytes.length >= 8
    && bytes[0] === 0x89
    && bytes[1] === 0x50
    && bytes[2] === 0x4e
    && bytes[3] === 0x47;
}

function looksLikeJpeg(bytes: Uint8Array) {
  return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

function looksLikeWebp(bytes: Uint8Array) {
  return bytes.length >= 12
    && bytes[0] === 0x52
    && bytes[1] === 0x49
    && bytes[2] === 0x46
    && bytes[3] === 0x46
    && bytes[8] === 0x57
    && bytes[9] === 0x45
    && bytes[10] === 0x42
    && bytes[11] === 0x50;
}

function sniffContentType(bytes: Uint8Array, fallback: string) {
  if (looksLikePdf(bytes)) return "application/pdf";
  if (looksLikePng(bytes)) return "image/png";
  if (looksLikeJpeg(bytes)) return "image/jpeg";
  if (looksLikeWebp(bytes)) return "image/webp";
  return fallback || "application/octet-stream";
}

function isTrustedMediaType(value: string) {
  const type = value.split(";")[0].trim().toLowerCase();
  return type.startsWith("image/") || type === "application/pdf";
}

function mediaHeaders(contentType: string) {
  const isPdf = contentType.includes("pdf");
  return {
    "Content-Type": contentType,
    "Content-Disposition": "inline",
    "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
    ...(isPdf ? {} : { "X-Content-Type-Options": "nosniff" }),
  };
}

async function readPrefix(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  minBytes = 16,
) {
  const chunks: Uint8Array[] = [];
  let received = 0;

  while (received < minBytes) {
    const { done, value } = await reader.read();
    if (done || !value) break;
    chunks.push(value);
    received += value.length;
  }

  const prefix = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    prefix.set(chunk, offset);
    offset += chunk.length;
  }

  return { prefix, chunks };
}

function streamFromPrefix(
  chunks: Uint8Array[],
  reader: ReadableStreamDefaultReader<Uint8Array>,
) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
    },
    async pull(controller) {
      const { done, value } = await reader.read();
      if (done || !value) {
        controller.close();
        return;
      }
      controller.enqueue(value);
    },
    cancel() {
      return reader.cancel();
    },
  });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const path = url.searchParams.get("path")?.trim();
  const base = getApiBaseUrl();
  const apiOrigin = new URL(base).origin;
  const remoteUrl = unwrapMediaUrl(url.searchParams.get("url")?.trim() ?? "");
  let target: URL;

  if (remoteUrl) {
    try {
      target = new URL(remoteUrl);
    } catch {
      return new Response("Invalid URL", { status: 400 });
    }
    if (!isAllowedRemoteUrl(target, apiOrigin)) {
      return new Response("URL host is not allowed", { status: 403 });
    }
  } else if (path) {
    const trimmed = path.replace(/^\/+/, "").replace(/^storage\//, "");
    if (trimmed.includes("..") || trimmed.startsWith("api/pwa-media")) {
      return new Response("Invalid path", { status: 400 });
    }
    target = new URL(`${base}/storage/${trimmed}`);
  } else {
    return new Response("Missing path or url", { status: 400 });
  }

  const authorization = request.headers.get("authorization");
  const headers = new Headers({
    Accept: "image/*,application/pdf,application/octet-stream,*/*",
  });
  if (authorization && target.origin === apiOrigin) headers.set("Authorization", authorization);

  let response: Response;
  try {
    response = await fetch(target, {
      method: "GET",
      headers,
    });
  } catch {
    return new Response(null, { status: 502 });
  }

  if (!response.ok) {
    return new Response(null, { status: response.status });
  }

  const upstreamContentType = response.headers.get("content-type") || "";
  const inferred = inferContentType(target);
  const trustedUpstream = isTrustedMediaType(upstreamContentType)
    && !/html|json/i.test(upstreamContentType);

  if (trustedUpstream && response.body) {
    return new Response(response.body, {
      status: 200,
      headers: mediaHeaders(upstreamContentType.split(";")[0].trim()),
    });
  }

  if (!response.body) {
    return new Response(null, { status: 502 });
  }

  const reader = response.body.getReader();
  const { prefix, chunks } = await readPrefix(reader, 16);
  const sniffed = sniffContentType(prefix, inferred);
  const contentType = !upstreamContentType
    || /application\/octet-stream/i.test(upstreamContentType)
    || /text\/html/i.test(upstreamContentType)
    || /application\/json/i.test(upstreamContentType)
    ? sniffed
    : upstreamContentType.split(";")[0].trim();

  if (
    (/text\/html|application\/json/i.test(upstreamContentType)
      && !contentType.startsWith("image/")
      && !contentType.includes("pdf"))
    || contentType.includes("application/json")
    || contentType.includes("text/html")
  ) {
    await reader.cancel();
    return new Response(null, { status: 404 });
  }

  return new Response(streamFromPrefix(chunks, reader), {
    status: 200,
    headers: mediaHeaders(contentType),
  });
}
