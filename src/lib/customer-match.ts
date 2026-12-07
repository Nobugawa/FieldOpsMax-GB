export function phoneDigits(value: string): string {
  const raw = value.replace(/\D/g, "");
  return raw.length === 11 && raw.startsWith("1") ? raw.slice(1) : raw;
}

export function parseCustomFields(text: string): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const split = trimmed.indexOf(":");
    if (split <= 0) throw new Error(`Use key: value for "${trimmed}".`);
    const key = trimmed.slice(0, split).trim();
    if (!key) throw new Error(`Use key: value for "${trimmed}".`);
    fields[key] = trimmed.slice(split + 1).trim();
  }
  return fields;
}

export type DuplicateHit = { id: string; name: string; reasons: string[] };

export function findDuplicates(
  candidate: { name: string; phone: string; address: string },
  people: { id: string; name: string; phones: string[] }[],
  places: { customerId: string; line1: string }[],
): DuplicateHit[] {
  const name = candidate.name.trim().toLowerCase();
  const phone = phoneDigits(candidate.phone);
  const address = candidate.address.trim().toLowerCase();
  const hits: DuplicateHit[] = [];
  for (const person of people) {
    const reasons: string[] = [];
    if (name.length >= 2 && person.name.trim().toLowerCase() === name) reasons.push("same name");
    if (phone.length >= 7 && person.phones.map(phoneDigits).includes(phone)) reasons.push("same phone");
    if (address.length >= 5 && places.some((place) => place.customerId === person.id && place.line1.trim().toLowerCase() === address)) {
      reasons.push("same address");
    }
    if (reasons.length) hits.push({ id: person.id, name: person.name || "Unnamed", reasons });
  }
  return hits;
}
