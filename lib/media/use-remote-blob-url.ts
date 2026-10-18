"use client";

import { useEffect, useState } from "react";
import { toPwaMediaUrl } from "@/lib/media/pwa-media";

export function useRemoteBlobUrl(src?: string | null) {
  const [url, setUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [mime, setMime] = useState("");
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(Boolean(src));

  useEffect(() => {
    if (!src) {
      setUrl(null);
      setBlob(null);
      setMime("");
      setError(false);
      setLoading(false);
      return;
    }

    if (src.startsWith("blob:") || src.startsWith("data:")) {
      setUrl(src);
      setBlob(null);
      setMime("");
      setError(false);
      setLoading(false);
      return;
    }

    const proxied = toPwaMediaUrl(src);
    let objectUrl = "";
    let cancelled = false;
    setLoading(true);
    setError(false);
    setUrl(null);
    setBlob(null);
    setMime("");

    fetch(proxied)
      .then((response) => {
        if (!response.ok) throw new Error(`media ${response.status}`);
        return response.blob();
      })
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        if (cancelled) {
          URL.revokeObjectURL(objectUrl);
          objectUrl = "";
          return;
        }
        setUrl(objectUrl);
        setBlob(blob);
        setMime(blob.type || "");
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError(true);
        setLoading(false);
        setUrl(null);
        setBlob(null);
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src]);

  return { url, blob, mime, error, loading };
}
