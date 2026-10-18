"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import {
  getSwipePanelWidth,
  getSwipeTrackStyle,
  useSwipeTabs,
} from "@/lib/hooks/use-swipe-tabs";

type Pdfjs = typeof import("pdfjs-dist");

let pdfjsLoader: Promise<Pdfjs> | null = null;

function loadPdfjs() {
  if (!pdfjsLoader) {
    pdfjsLoader = import("pdfjs-dist")
      .then((pdfjs) => {
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        return pdfjs;
      })
      .catch((error) => {
        pdfjsLoader = null;
        throw error;
      });
  }
  return pdfjsLoader;
}

function pageIdsFor(count: number) {
  return Array.from({ length: Math.max(count, 1) }, (_, index) => String(index + 1));
}

function PdfPageCanvas({
  pdf,
  pageNumber,
  width,
  active,
  paint,
}: {
  pdf: PDFDocumentProxy;
  pageNumber: number;
  width: number;
  active: boolean;
  paint: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !paint || width < 32) return;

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
  }, [pdf, pageNumber, width, paint]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden={!active}
      className="block h-auto min-h-72 w-full bg-white"
    />
  );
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
  const [page, setPage] = useState("1");
  const [failed, setFailed] = useState(false);
  const pageIds = useMemo(() => pageIdsFor(pageCount), [pageCount]);
  const activePage = pageIds.includes(page) ? page : (pageIds[0] ?? "1");
  const {
    swipeOffsetX,
    isSwiping,
    containerWidth,
    ...swipeHandlers
  } = useSwipeTabs({
    value: activePage,
    values: pageIds,
    onValueChange: setPage,
  });
  const activeIndex = Math.max(0, pageIds.indexOf(activePage));

  useEffect(() => {
    let cancelled = false;
    let loaded: PDFDocumentProxy | null = null;
    let task: PDFDocumentLoadingTask | null = null;

    const open = async () => {
      setFailed(false);
      setPdf(null);
      setPageCount(0);
      setPage("1");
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
        data-allow-tab-swipe
        className="relative touch-pan-y overflow-hidden bg-white"
        {...swipeHandlers}
      >
        <div
          style={getSwipeTrackStyle(
            activeIndex,
            pageIds.length,
            swipeOffsetX,
            isSwiping,
            containerWidth,
          )}
        >
          {pageIds.map((id, index) => (
            <div
              key={id}
              className="min-w-full shrink-0 bg-white"
              style={{ width: getSwipePanelWidth(pageIds.length) }}
              aria-hidden={id === activePage ? undefined : true}
            >
              {pdf ? (
                <PdfPageCanvas
                  pdf={pdf}
                  pageNumber={index + 1}
                  width={containerWidth}
                  active={id === activePage}
                  paint={Math.abs(index - activeIndex) <= 1}
                />
              ) : (
                <div className="min-h-72 w-full bg-white" />
              )}
            </div>
          ))}
        </div>
      </div>

      {pageCount > 1 ? (
        <div
          data-no-tab-swipe
          className="flex items-center justify-center gap-3 px-4 py-2.5"
        >
          <div className="flex items-center gap-1.5" aria-label={`${title}, halaman ${activePage} dari ${pageCount}`}>
            {pageIds.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setPage(id)}
                className={`h-1.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                  id === activePage ? "w-5 bg-sky-600" : "w-1.5 bg-slate-300"
                }`}
                aria-label={`Halaman ${id}`}
                aria-current={id === activePage ? "true" : undefined}
              />
            ))}
          </div>
          <p className="text-[10px] font-bold tracking-wide text-slate-400 uppercase">
            {activePage} / {pageCount}
          </p>
        </div>
      ) : null}
    </div>
  );
}
