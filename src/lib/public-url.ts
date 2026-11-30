/** Empty in local dev. Set to `/FieldOpsMax-GB` for the GitHub Pages project site. */
function basePath(): string {
  const raw = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  if (raw === "/" || raw === "") return "";
  return raw.endsWith("/") ? raw.slice(0, -1) : raw;
}

/** Root-relative path including the Pages subpath and a trailing slash. */
export function appPath(path: string): string {
  const withLeading = path.startsWith("/") ? path : `/${path}`;
  const withTrailing = withLeading.endsWith("/") ? withLeading : `${withLeading}/`;
  return `${basePath()}${withTrailing}`;
}

/** Absolute URL for copy-link and SMS. Next's router already prefixes <Link>. */
export function absoluteAppUrl(path: string): string {
  const relative = appPath(path);
  if (typeof window === "undefined") return relative;
  return `${window.location.origin}${relative}`;
}
