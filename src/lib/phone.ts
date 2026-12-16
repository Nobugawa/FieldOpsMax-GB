const EXTENSION = /(?:^|\s)(?:ext\.?|x)\s*(\d+)\s*$/i;

function foreign(value: string): boolean {
  const compact = value.replace(/[\s().-]/g, "");
  return compact.startsWith("+") && !compact.startsWith("+1");
}

function extensionOf(value: string): { digits: string; index: number } | null {
  const match = value.match(EXTENSION);
  if (!match || match.index == null) return null;
  return { digits: match[1], index: match.index };
}

function group(digits: string): string | null {
  if (!digits) return "";
  if (digits.length === 11 && digits.startsWith("1")) {
    const rest = digits.slice(1);
    return `1-${rest.slice(0, 3)}-${rest.slice(3, 6)}-${rest.slice(6)}`;
  }
  if (digits.length > 10) return null;
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
}

/** US numbers as 973-277-2420. Partial entry stays hyphenated. Extensions and other countries stay readable. */
export function formatPhone(value: string): string {
  const raw = value.trim();
  if (!raw) return "";
  if (foreign(raw)) return raw;
  const extension = extensionOf(raw);
  const main = extension ? raw.slice(0, extension.index).trim() : raw;
  const formatted = group(main.replace(/\D/g, ""));
  if (formatted == null) return raw;
  if (!formatted) return extension ? `x${extension.digits}` : "";
  return extension ? `${formatted} x${extension.digits}` : formatted;
}

/** Reformat while typing. Deleting a hyphen also drops the digit it was attached to. */
export function formatPhoneInput(previous: string, incoming: string): string {
  if (foreign(incoming) || /[a-z]/i.test(incoming)) return formatPhone(incoming);
  const previousDigits = previous.replace(/\D/g, "");
  let nextDigits = incoming.replace(/\D/g, "");
  if (incoming.length < previous.length && nextDigits === previousDigits && previousDigits.length > 0) {
    nextDigits = previousDigits.slice(0, -1);
  }
  return group(nextDigits) ?? incoming;
}

export function telHref(phone: string): string {
  const raw = phone.trim();
  if (!raw) return "tel:";
  if (foreign(raw)) {
    const compact = raw.replace(/[^\d+]/g, "");
    return `tel:${compact}`;
  }
  const extension = extensionOf(raw);
  let digits = (extension ? raw.slice(0, extension.index) : raw).replace(/\D/g, "");
  if (digits.length === 10) digits = `1${digits}`;
  const href = digits ? `tel:+${digits}` : "tel:";
  return extension ? `${href};ext=${extension.digits}` : href;
}

export function phoneMatches(query: string, ...numbers: string[]): boolean {
  const digits = query.replace(/\D/g, "");
  if (digits.length < 3) return false;
  return numbers.join("").replace(/\D/g, "").includes(digits);
}
