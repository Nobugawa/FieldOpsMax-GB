"use client";

import { useEffect, useRef } from "react";
import type { InkPoint } from "@/lib/ink/types";

export type StylusHandlers = {
  onStart: (point: InkPoint) => void;
  onMove: (point: InkPoint) => void;
  onEnd: () => void;
};

/** Pointer Events ink. Ignores touch while a pen is down, and all touch when pen-only is on. */
export function useStylus(
  ref: React.RefObject<HTMLElement | null>,
  handlers: StylusHandlers,
  penOnly: boolean,
) {
  const penDown = useRef(false);
  const last = useRef<InkPoint | null>(null);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const pointFrom = (event: PointerEvent): InkPoint => {
      const rect = el.getBoundingClientRect();
      const scaleX = el instanceof HTMLCanvasElement && rect.width ? el.width / rect.width : 1;
      const scaleY = el instanceof HTMLCanvasElement && rect.height ? el.height / rect.height : 1;
      const raw: InkPoint = {
        x: (event.clientX - rect.left) * scaleX,
        y: (event.clientY - rect.top) * scaleY,
        pressure: event.pressure || (event.pointerType === "mouse" ? 0.5 : 0.4),
        tiltX: event.tiltX || 0,
        tiltY: event.tiltY || 0,
        t: event.timeStamp,
        pointerType: event.pointerType,
      };
      const previous = last.current;
      if (!previous) return raw;
      return {
        ...raw,
        x: previous.x * 0.35 + raw.x * 0.65,
        y: previous.y * 0.35 + raw.y * 0.65,
      };
    };

    const down = (event: PointerEvent) => {
      if (penOnly && event.pointerType !== "pen") return;
      if (penDown.current && event.pointerType === "touch") return;
      if (event.pointerType === "pen") penDown.current = true;
      event.preventDefault();
      el.setPointerCapture(event.pointerId);
      const point = pointFrom(event);
      last.current = point;
      handlersRef.current.onStart(point);
    };
    const move = (event: PointerEvent) => {
      if (penOnly && event.pointerType !== "pen") return;
      if (penDown.current && event.pointerType === "touch") return;
      if (!last.current) return;
      if (event.pointerType === "pen") penDown.current = true;
      event.preventDefault();
      const point = pointFrom(event);
      last.current = point;
      handlersRef.current.onMove(point);
    };
    const up = (event: PointerEvent) => {
      if (event.pointerType === "pen") penDown.current = false;
      last.current = null;
      handlersRef.current.onEnd();
    };

    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, [penOnly, ref]);
}
