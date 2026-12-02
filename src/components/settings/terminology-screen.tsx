"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/shell/page-header";
import { useTerms } from "@/lib/terminology-context";
import { ALTERNATIVES, PRESETS, TERM_KEYS, TERM_LABEL, type TermKey } from "@/lib/terminology";

export function TerminologyScreen() {
  const { terminology, setPrefix, resetAll, applyPreset } = useTerms();

  return (
    <div>
      <PageHeader
        eyebrow="Settings"
        title="Words and labels"
        description="These words belong to the tenant. Everyone in Great Precision sees the same labels in this prototype. A per-person override is possible later and is not built."
      />
      <div className="mb-4 flex flex-wrap gap-2">
        {PRESETS.map((preset) => (
          <Button key={preset.id} variant="outline" className="h-10" onClick={() => applyPreset(preset.terminology)}>
            {preset.label}
          </Button>
        ))}
        <Button variant="outline" className="h-10" onClick={resetAll}>
          Reset all
        </Button>
      </div>
      <div className="max-w-[720px] overflow-hidden rounded-2xl border border-border bg-card">
        <table className="w-full text-sm">
          <caption className="sr-only">Tenant terminology</caption>
          <thead className="bg-muted/70 text-left">
            <tr>
              <th className="px-3 py-2 font-medium">Term</th>
              <th className="px-3 py-2 font-medium">Singular</th>
              <th className="px-3 py-2 font-medium">Plural</th>
              <th className="px-3 py-2 font-medium">Common alternatives</th>
              <th className="px-3 py-2 font-medium">Reset</th>
            </tr>
          </thead>
          <tbody>
            {TERM_KEYS.map((key, index) => (
              <TermRow key={key} termKey={key} striped={index % 2 === 1} />
            ))}
          </tbody>
        </table>
      </div>
      <section className="mt-6 max-w-[720px] rounded-2xl border border-border bg-card p-4">
        <h2 className="font-semibold">Number prefixes</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          GPPS numbers use the prefix as typed. GPFM keeps a GPFM- mark in front so the two brands stay apart.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {(["job", "estimate", "invoice"] as const).map((key) => (
            <label key={key} className="grid gap-1 text-sm">
              <span className="font-medium">{TERM_LABEL[key]}</span>
              <Input
                value={terminology.prefixes[key]}
                aria-label={`${TERM_LABEL[key]} prefix`}
                onChange={(event) => setPrefix(key, event.target.value)}
                className="h-11"
              />
            </label>
          ))}
        </div>
      </section>
    </div>
  );
}

function TermRow({ termKey, striped }: { termKey: TermKey; striped: boolean }) {
  const { terminology, setTerm, resetTerm } = useTerms();
  const pair = terminology.terms[termKey];
  const options = ALTERNATIVES[termKey];
  const selected = options.findIndex((option) => option.singular === pair.singular && option.plural === pair.plural);

  return (
    <tr className={striped ? "bg-muted/40" : ""}>
      <th scope="row" className="px-3 py-2 text-left font-medium">{TERM_LABEL[termKey]}</th>
      <td className="px-3 py-2">
        <Input
          aria-label={`${TERM_LABEL[termKey]} singular`}
          value={pair.singular}
          onChange={(event) => setTerm(termKey, { ...pair, singular: event.target.value })}
          className="h-10"
        />
      </td>
      <td className="px-3 py-2">
        <Input
          aria-label={`${TERM_LABEL[termKey]} plural`}
          value={pair.plural}
          onChange={(event) => setTerm(termKey, { ...pair, plural: event.target.value })}
          className="h-10"
        />
      </td>
      <td className="px-3 py-2">
        <select
          aria-label={`${TERM_LABEL[termKey]} alternatives`}
          value={selected >= 0 ? String(selected) : "custom"}
          onChange={(event) => {
            if (event.target.value === "custom") return;
            setTerm(termKey, options[Number(event.target.value)]);
          }}
          className="h-10 w-full rounded-lg border border-input bg-background px-2"
        >
          {options.map((option, index) => (
            <option key={option.singular} value={index}>{option.singular}</option>
          ))}
          {selected < 0 ? <option value="custom">Custom</option> : null}
        </select>
      </td>
      <td className="px-3 py-2">
        <Button variant="outline" className="h-10" onClick={() => resetTerm(termKey)}>
          Reset
        </Button>
      </td>
    </tr>
  );
}
