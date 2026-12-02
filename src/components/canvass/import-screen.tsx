"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shell/page-header";
import { TypeToConfirm } from "@/components/delete/type-to-confirm";
import { useCanvass } from "@/lib/canvass/store";
import { parseCanvassWorkbook } from "@/lib/canvass/parse-xlsx";

export function ImportScreen() {
  const { source, data, importDataset, clearDeviceData } = useCanvass();
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <div>
      <PageHeader
        eyebrow="Settings"
        title="Import"
        description="Choose a workbook from Files or Google Drive. SheetJS reads it in the browser. This does not upload the file and does not replace the signed-in list."
      />
      <section className="max-w-[720px] rounded-2xl border border-border bg-card p-4">
        <h2 className="font-semibold">Import to this device only (offline demo)</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {source === "device"
            ? `${data.businesses.length} businesses from an imported file are on this device.`
            : `${data.businesses.length} fictional sample businesses are showing. Import replaces them on this device only.`}
        </p>
        <label className="mt-3 block text-sm font-medium" htmlFor="canvass-file">Workbook</label>
        <input
          id="canvass-file"
          className="mt-1 block w-full text-sm"
          type="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            setBusy(true);
            setError("");
            try {
              const buffer = await file.arrayBuffer();
              const parsed = parseCanvassWorkbook(buffer);
              if (!parsed.businesses.length && !parsed.plazas.length) {
                setError("No Businesses or Plazas sheet was found.");
                return;
              }
              await importDataset(parsed);
              toast.success(`Imported ${parsed.businesses.length} businesses`);
            } catch {
              setError("That file could not be read. Use the canvass workbook (.xlsx).");
            } finally {
              setBusy(false);
            }
          }}
        />
        {busy ? <p className="mt-2 text-sm">Reading the workbook…</p> : null}
        {error ? <p role="alert" className="mt-2 text-sm text-destructive">{error}</p> : null}
        <Button className="mt-4 h-11" variant="outline" onClick={() => setOpen(true)} disabled={source !== "device"}>
          Clear imported data
        </Button>
      </section>
      <TypeToConfirm
        open={open}
        title="Clear imported data"
        description="This removes the workbook from this browser and shows the fictional sample list again. Type CLEAR."
        expected="CLEAR"
        confirmLabel="Clear imported data"
        onOpenChange={setOpen}
        onConfirm={async () => {
          await clearDeviceData();
          toast.success("Imported canvass data cleared");
        }}
      />
    </div>
  );
}
