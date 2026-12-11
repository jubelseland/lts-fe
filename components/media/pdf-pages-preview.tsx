"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from "pdfjs-dist";

type Pdfjs = typeof import("pdfjs-dist");

let pdfjsLoader: Promise<Pdfjs> | null = null;

function loadPdfjs() {
  if (!pdfjsLoader) {
    pdfjsLoader = import("pdfjs-dist")
      .then((pdfjs) => {
        // Versi di query menjaga worker tetap sama dengan API pdf.js
        // dan melewati cache service worker versi lama.
        pdfjs.GlobalWorkerOptions.workerSrc = `/pdf.worker.min.mjs?v=${pdfjs.version}`;
        return pdfjs;
      })
      .catch((error) => {
        pdfjsLoader = null;
        throw error;
      });
  }
  return pdfjsLoader;
}

function PdfPageCanvas({
  pdf,
  pageNumber,
  width,
}: {
  pdf: PDFDocumentProxy;
  pageNumber: number;
  width: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width < 32) return;

    let cancelled = false;
    let renderTask: RenderTask | null = null;

    const draw = async () => {
      const pdfPage = await pdf.getPage(pageNumber);
      if (cancelled) return;
      const unscaled = pdfPage.getViewport({ scale: 1 });
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = pdfPage.getViewport({ scale: (width / unscaled.width) * dpr });
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const context = canvas.getContext("2d", { alpha: false });
      if (!context) return;
      renderTask = pdfPage.render({
        canvas,
        canvasContext: context,
        viewport,
      });
      await renderTask.promise;
    };

    void draw().catch(() => undefined);

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdf, pageNumber, width]);

  return <canvas ref={canvasRef} className="block h-auto w-full max-w-full bg-white" />;
}

export function PdfPagesPreview({
  data,
  title,
  className,
}: {
  data: Blob;
  title: string;
  className?: string;
}) {
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [failed, setFailed] = useState(false);
  const [width, setWidth] = useState(0);
  const observerRef = useRef<ResizeObserver | null>(null);

  const bindHost = useCallback((node: HTMLDivElement | null) => {
    observerRef.current?.disconnect();
    observerRef.current = null;
    if (!node) return;

    const measure = () => {
      const next = Math.floor(node.getBoundingClientRect().width);
      if (next > 0) setWidth((prev) => (prev === next ? prev : next));
    };
    measure();

    if (typeof ResizeObserver === "undefined") return;
    observerRef.current = new ResizeObserver(measure);
    observerRef.current.observe(node);
  }, []);

  useEffect(() => () => observerRef.current?.disconnect(), []);

  useEffect(() => {
    let cancelled = false;
    let loaded: PDFDocumentProxy | null = null;
    let task: PDFDocumentLoadingTask | null = null;

    const open = async () => {
      setFailed(false);
      setPdf(null);
      setPageCount(0);
      try {
        const pdfjs = await loadPdfjs();
        if (cancelled) return;
        const bytes = new Uint8Array(await data.arrayBuffer());
        if (cancelled) return;
        task = pdfjs.getDocument({
          data: bytes,
          disableRange: true,
          disableStream: true,
        });
        const document = await task.promise;
        loaded = document;
        if (cancelled) {
          await document.cleanup();
          await task.destroy();
          return;
        }
        setPdf(document);
        setPageCount(document.numPages);
      } catch {
        if (!cancelled) setFailed(true);
      }
    };

    void open();

    return () => {
      cancelled = true;
      void loaded?.cleanup();
      void task?.destroy();
    };
  }, [data]);

  if (failed) {
    return (
      <div className="flex min-h-64 items-center justify-center bg-slate-50 px-6 text-center">
        <p className="text-xs font-semibold leading-relaxed text-slate-500">
          Pratinjau PDF gagal dimuat. Periksa koneksi lalu buka ulang halaman ini.
        </p>
      </div>
    );
  }

  return (
    <div className={className ?? "w-full bg-white"}>
      <div
        ref={bindHost}
        role="document"
        aria-label={title}
        className="flex w-full flex-col gap-2 overflow-x-hidden bg-slate-100 touch-pan-y"
      >
        {pdf ? (
          Array.from({ length: pageCount }, (_, index) => (
            <PdfPageCanvas key={index + 1} pdf={pdf} pageNumber={index + 1} width={width} />
          ))
        ) : (
          <div className="min-h-72 w-full bg-white" />
        )}
      </div>

      {pageCount > 1 ? (
        <p className="px-4 py-2.5 text-center text-[10px] font-bold tracking-wide text-slate-400 uppercase">
          {pageCount} halaman
        </p>
      ) : null}
    </div>
  );
}
