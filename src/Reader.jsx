import React, { useEffect, useState, useRef } from "react";
import { ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";
import * as pdfjs from "pdfjs-dist/build/pdf.mjs";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
pdfjs.GlobalWorkerOptions.workerSrc = worker;
export default function Reader({ id, start }) {
  const [pdf, set] = useState(),
    [num, go] = useState(start || 1),
    [zoom, scale] = useState(1),
    [attempt, retry] = useState(0),
    [error, fail] = useState(false),
    [busy, wait] = useState(true);
  const ref = useRef(),
    area = useRef();
  useEffect(() => {
    const task = pdfjs.getDocument({
      url: "/reference/" + id + ".pdf",
      disableAutoFetch: true,
      disableStream: true,
      rangeChunkSize: 524288,
      useWasm: false,
      wasmUrl: location.origin + "/pdf-codecs/",
      isEvalSupported: false,
    });
    let stop = false;
    task.promise
      .then((f) => {
        if (!stop) set(f);
      })
      .catch(() => {
        if (!stop) fail(true);
      });
    return () => {
      stop = true;
      task.destroy();
    };
  }, [id, attempt]);
  useEffect(() => {
    if (!pdf) return;
    let stop = false,
      render;
    wait(true);
    pdf
      .getPage(num)
      .then((page) => {
        if (stop) return;
        const ctx = ref.current.getContext("2d");
        const width = area.current.clientWidth;
        const factor = Math.min(
          2300,
          width * zoom * Math.max(2, devicePixelRatio),
        );
        const viewport = page.getViewport({
          scale: factor / page.getViewport({ scale: 1 }).width,
        });
        ctx.canvas.width = viewport.width;
        ctx.canvas.height = viewport.height;
        area.current.scrollTo(0, 0);
        render = page.render({ canvasContext: ctx, viewport });
        return render.promise;
      })
      .then(() => {
        if (!stop) wait(false);
      })
      .catch(() => {
        if (!stop) fail(true);
      });
    return () => {
      stop = true;
      render?.cancel();
    };
  }, [num, pdf, zoom]);
  if (error)
    return (
      <div role="alert">
        <p>
          Couldn’t load page {num}. Check your connection or use the rulebook
          link above.
        </p>
        <button
          className="outline"
          onClick={() => {
            set(undefined);
            fail(false);
            wait(true);
            retry((n) => n + 1);
          }}
        >
          Retry page {num}
        </button>
      </div>
    );
  return (
    <>
      <div className="bar reader">
        <button
          aria-label="Previous page"
          disabled={!pdf || num <= 1}
          onClick={() => go(num - 1)}
        >
          <ChevronLeft />
        </button>
        {pdf && (
          <select
            aria-label="Page"
            value={num}
            onChange={(e) => go(+e.target.value)}
          >
            {Array.from({ length: pdf.numPages }, (_, i) => (
              <option key={i} value={i + 1}>
                {i + 1} / {pdf.numPages}
              </option>
            ))}
          </select>
        )}
        <button
          aria-label="Next page"
          disabled={!pdf || num >= pdf.numPages}
          onClick={() => go(num + 1)}
        >
          <ChevronRight />
        </button>
        <button
          aria-label="Zoom out"
          disabled={zoom <= 1}
          onClick={() => scale(zoom - 0.5)}
        >
          <Minus />
        </button>
        <button
          aria-label="Zoom in"
          disabled={zoom >= 4}
          onClick={() => scale(zoom + 0.5)}
        >
          <Plus />
        </button>
      </div>
      {busy && <small>Loading page {num}…</small>}
      <div
        ref={area}
        style={{ overflow: "auto", maxHeight: "55dvh", background: "#fff" }}
      >
        <canvas
          aria-label={"Rulebook page " + num}
          ref={ref}
          style={{
            display: "block",
            width: zoom * 100 + "%",
            visibility: busy ? "hidden" : "visible",
          }}
        />
      </div>
    </>
  );
}
