"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useStylus } from "@/lib/ink/use-stylus";
import { blobToDataUrl, compressJpeg } from "@/lib/ink/compress-photo";
import type { AnnotationLayer, InkStroke, PhotoAnnotation } from "@/lib/ink/types";

const TOOLS = ["pen", "arrow", "rect", "circle", "text", "highlight", "blur", "measure"] as const;
type Tool = (typeof TOOLS)[number];

function render(ctx: CanvasRenderingContext2D, image: HTMLImageElement | null, layers: AnnotationLayer[]) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  if (image) ctx.drawImage(image, 0, 0, ctx.canvas.width, ctx.canvas.height);
  else {
    ctx.fillStyle = "#d9e4dc";
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.fillStyle = "#1e4d3a";
    ctx.font = "20px Arial";
    ctx.fillText("Add a photo to mark up", 24, 48);
  }
  for (const layer of layers) {
    ctx.save();
    if (layer.type === "pen") {
      ctx.strokeStyle = layer.stroke.color;
      ctx.lineWidth = layer.stroke.width;
      ctx.lineCap = "round";
      ctx.beginPath();
      layer.stroke.points.forEach((point, index) => {
        if (index === 0) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
      });
      ctx.stroke();
    } else if (layer.type === "arrow" || layer.type === "measure") {
      ctx.strokeStyle = layer.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(layer.x1, layer.y1);
      ctx.lineTo(layer.x2, layer.y2);
      ctx.stroke();
      if (layer.type === "measure") {
        ctx.fillStyle = layer.color;
        ctx.font = "14px Arial";
        ctx.fillText(layer.label ?? "measure", (layer.x1 + layer.x2) / 2, (layer.y1 + layer.y2) / 2 - 6);
      }
    } else if (layer.type === "rect" || layer.type === "highlight" || layer.type === "blur") {
      ctx.globalAlpha = layer.type === "rect" ? 1 : 0.35;
      ctx.fillStyle = layer.type === "blur" ? "#94a3b8" : layer.color;
      ctx.strokeStyle = layer.color;
      ctx.lineWidth = 2;
      if (layer.type === "rect") ctx.strokeRect(layer.x, layer.y, layer.w, layer.h);
      else ctx.fillRect(layer.x, layer.y, layer.w, layer.h);
    } else if (layer.type === "circle") {
      ctx.strokeStyle = layer.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(layer.x + layer.w / 2, layer.y + layer.h / 2, Math.abs(layer.w / 2), Math.abs(layer.h / 2), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (layer.type === "text") {
      ctx.fillStyle = layer.color;
      ctx.font = "16px Arial";
      ctx.fillText(layer.text, layer.x, layer.y);
    }
    ctx.restore();
  }
}

export function ImageAnnotator({ sourceId = "photo", onSave, onPhoto }: { sourceId?: string; onSave?: (doc: PhotoAnnotation) => void; onPhoto?: (dataUrl: string) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const [tool, setTool] = useState<Tool>("pen");
  const [penOnly, setPenOnly] = useState(false);
  const [layers, setLayers] = useState<AnnotationLayer[]>([]);
  const [redo, setRedo] = useState<AnnotationLayer[]>([]);
  const [draft, setDraft] = useState<AnnotationLayer | null>(null);
  const [text, setText] = useState("Note");
  const color = "#b42318";
  const cameraRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function loadPhoto(file: File | undefined) {
    if (!file) return;
    const jpeg = await compressJpeg(file, 2560);
    const dataUrl = await blobToDataUrl(jpeg);
    const image = new Image();
    image.onload = () => {
      imageRef.current = image;
      setLayers([]);
      paint([]);
      onPhoto?.(dataUrl);
    };
    image.src = dataUrl;
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) render(ctx, null, []);
  }, []);

  function paint(next: AnnotationLayer[]) {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    render(ctx, imageRef.current, next);
  }

  function push(layer: AnnotationLayer) {
    setLayers((current) => {
      const next = [...current, layer];
      paint(next);
      return next;
    });
    setRedo([]);
  }

  useStylus(
    canvasRef,
    {
      onStart: (point) => {
        if (tool === "pen") {
          const stroke: InkStroke = { id: `p_${point.t}`, color, width: 2 + point.pressure * 3, points: [point] };
          setDraft({ id: stroke.id, type: "pen", stroke });
          return;
        }
        if (tool === "text") {
          push({ id: `t_${point.t}`, type: "text", x: point.x, y: point.y, text, color });
          return;
        }
        const id = `a_${point.t}`;
        if (tool === "arrow" || tool === "measure") {
          setDraft({ id, type: tool, x1: point.x, y1: point.y, x2: point.x, y2: point.y, color, label: tool === "measure" ? "12 ft" : undefined });
        } else {
          setDraft({ id, type: tool, x: point.x, y: point.y, w: 1, h: 1, color });
        }
      },
      onMove: (point) => {
        setDraft((current) => {
          if (!current) return current;
          if (current.type === "pen") {
            const next: AnnotationLayer = { ...current, stroke: { ...current.stroke, points: [...current.stroke.points, point] } };
            paint([...layers, next]);
            return next;
          }
          if (current.type === "arrow" || current.type === "measure") {
            const next: AnnotationLayer = { ...current, x2: point.x, y2: point.y };
            paint([...layers, next]);
            return next;
          }
          if (current.type === "rect" || current.type === "circle" || current.type === "highlight" || current.type === "blur") {
            const next: AnnotationLayer = { ...current, w: point.x - current.x, h: point.y - current.y };
            paint([...layers, next]);
            return next;
          }
          return current;
        });
      },
      onEnd: () => {
        setDraft((current) => {
          if (current) push(current);
          return null;
        });
      },
    },
    penOnly,
  );

  return (
    <div className="max-w-[720px]">
      <div className="mb-2 flex flex-wrap gap-1">
        {TOOLS.map((item) => (
          <button key={item} type="button" aria-pressed={tool === item} onClick={() => setTool(item)} className={`rounded-full px-2 py-1 text-xs ${tool === item ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
            {item}
          </button>
        ))}
        <label className="flex items-center gap-1 text-xs">
          <input type="checkbox" checked={penOnly} onChange={(event) => setPenOnly(event.target.checked)} />
          Pen only
        </label>
      </div>
      {tool === "text" ? (
        <input value={text} onChange={(event) => setText(event.target.value)} aria-label="Annotation text" className="mb-2 h-10 w-full max-w-xs rounded-lg border px-2" />
      ) : null}
      <div className="mb-2 flex flex-wrap gap-2">
        <Button type="button" variant="outline" className="h-11" onClick={() => cameraRef.current?.click()}>Take photo</Button>
        <Button type="button" variant="outline" className="h-11" onClick={() => fileRef.current?.click()}>Choose file</Button>
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="sr-only" aria-label="Take photo" onChange={(event) => { void loadPhoto(event.target.files?.[0]); event.target.value = ""; }} />
        <input ref={fileRef} type="file" accept="image/*" className="sr-only" aria-label="Choose a photo" onChange={(event) => { void loadPhoto(event.target.files?.[0]); event.target.value = ""; }} />
      </div>
      <canvas ref={canvasRef} width={680} height={320} className="w-full max-w-[680px] touch-none rounded-2xl border border-[#5c564c] bg-white" aria-label="Photo annotation" />
      <div className="mt-2 flex flex-wrap gap-2">
        <Button type="button" variant="outline" className="h-9" onClick={() => setLayers((current) => { const next = current.slice(0, -1); if (current.at(-1)) setRedo((rows) => [current.at(-1)!, ...rows]); paint(next); return next; })}>Undo</Button>
        <Button type="button" variant="outline" className="h-9" disabled={redo.length === 0} onClick={() => setRedo((rows) => { const [first, ...rest] = rows; if (first) setLayers((current) => { const next = [...current, first]; paint(next); return next; }); return rest; })}>Redo</Button>
        <Button
          type="button"
          className="h-9"
          onClick={() => {
            const canvas = canvasRef.current;
            if (!canvas) return;
            onSave?.({
              id: `ann_${Date.now()}`,
              sourceId,
              layers,
              pngDataUrl: canvas.toDataURL("image/png"),
              createdAt: new Date().toISOString(),
            });
          }}
        >
          Export flattened PNG
        </Button>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Marks stay on a layer. The original photo is not changed. {draft ? "Drawing." : `${layers.length} layers.`}</p>
    </div>
  );
}
