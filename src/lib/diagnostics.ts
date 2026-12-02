export type Diagnostic = {
  at: string;
  message: string;
  detail: string;
};

const items: Diagnostic[] = [];
const listeners = new Set<() => void>();

export function logDiagnostic(message: string, detail = ""): void {
  items.unshift({ at: new Date().toISOString(), message, detail: detail.slice(0, 2000) });
  if (items.length > 40) items.pop();
  for (const listener of listeners) listener();
  if (typeof console !== "undefined") console.warn(`[canvass] ${message}`, detail);
}

export function readDiagnostics(): Diagnostic[] {
  return [...items];
}

export function subscribeDiagnostics(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
