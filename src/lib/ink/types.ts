export type InkPoint = {
  x: number;
  y: number;
  pressure: number;
  tiltX: number;
  tiltY: number;
  t: number;
  pointerType: string;
};

export type InkStroke = {
  id: string;
  color: string;
  width: number;
  points: InkPoint[];
};

export type InkDocument = {
  id: string;
  strokes: InkStroke[];
  pngDataUrl: string;
  ocr_status: "none" | "pending" | "done";
  ocr_text: string;
  ocr_engine: string;
  createdAt: string;
};

export type AnnotationLayer =
  | { id: string; type: "pen"; stroke: InkStroke }
  | { id: string; type: "arrow" | "measure"; x1: number; y1: number; x2: number; y2: number; color: string; label?: string }
  | { id: string; type: "rect" | "circle" | "highlight" | "blur"; x: number; y: number; w: number; h: number; color: string }
  | { id: string; type: "text"; x: number; y: number; text: string; color: string };

export type PhotoAnnotation = {
  id: string;
  sourceId: string;
  layers: AnnotationLayer[];
  pngDataUrl: string;
  createdAt: string;
};
