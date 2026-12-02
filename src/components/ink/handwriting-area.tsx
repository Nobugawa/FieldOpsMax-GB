"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useStylus } from "@/lib/ink/use-stylus";
import type { InkDocument, InkPoint, InkStroke } from "@/lib/ink/types";

function draw(canvas: HTMLCanvasElement, strokes: InkStroke[]) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#fffdf8";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#1c1915";
  for (const stroke of strokes) {
    ctx.beginPath();
    ctx.lineWidth = stroke.width;
    stroke.points.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.stroke();
  }
}

export function HandwritingArea({ onSave }: { onSave?: (doc: InkDocument) => void }) {
  const host = useRef<HTMLCanvasElement>(null);
  const [penOnly, setPenOnly] = useState(false);
  const [strokes, setStrokes] = useState<InkStroke[]>([]);
  const [active, setActive] = useState<InkStroke | null>(null);
  const [saved, setSaved] = useState<InkDocument | null>(null);

  useEffect(() => {
    const canvas = host.current;
    if (canvas) draw(canvas, []);
  }, []);

  function paint(next: InkStroke[]) {
    const canvas = host.current;
    if (canvas) draw(canvas, next);
  }

  useStylus(
    host,
    {
      onStart: (point: InkPoint) => {
        const stroke: InkStroke = {
          id: `s_${point.t}`,
          color: "#1c1915",
          width: 1.5 + point.pressure * 3,
          points: [point],
        };
        setActive(stroke);
        paint([...strokes, stroke]);
      },
      onMove: (point) => {
        setActive((current) => {
          if (!current) return current;
          const stroke = { ...current, points: [...current.points, point] };
          paint([...strokes, stroke]);
          return stroke;
        });
      },
      onEnd: () => {
        setActive((current) => {
          if (current) setStrokes((rows) => [...rows, current]);
          return null;
        });
      },
    },
    penOnly,
  );

  return (
    <div className="max-w-[720px]">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
        <span className="font-medium">Handwritten note</span>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={penOnly} onChange={(event) => setPenOnly(event.target.checked)} />
          Pen only
        </label>
        <Button type="button" variant="outline" className="h-8" onClick={() => { setStrokes([]); paint([]); }}>
          Clear
        </Button>
        <Button
          type="button"
          className="h-8"
          onClick={() => {
            const canvas = host.current;
            if (!canvas) return;
            const doc: InkDocument = {
              id: `ink_${Date.now()}`,
              strokes,
              pngDataUrl: canvas.toDataURL("image/png"),
              ocr_status: "none",
              ocr_text: "",
              ocr_engine: "",
              createdAt: new Date().toISOString(),
            };
            setSaved(doc);
            onSave?.(doc);
          }}
        >
          Save note
        </Button>
      </div>
      <canvas ref={host} width={680} height={220} className="w-full max-w-[680px] touch-none rounded-2xl border border-border bg-[#fffdf8]" aria-label="Handwriting area" />
      <p className="mt-1 text-xs text-muted-foreground">
        Strokes keep x, y, pressure, and time. OCR status is {saved?.ocr_status ?? "none"}. No recognition service is called.
        {active ? "" : ""}
      </p>
    </div>
  );
}
