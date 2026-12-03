"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/shell/page-header";
import { formatEt } from "@/lib/format";
import { loadMembership } from "@/lib/canvass-repo";
import { getSupabase } from "@/lib/supabase/client";
import { useSession } from "@/lib/supabase/auth";

type Version = { id: string; label: string; fileName: string; notes: string; uploadedAt: string; current: boolean; storagePath: string; bytes?: string };
type Doc = { id: string; title: string; category: string; audience: string; description: string; versions: Version[] };

const SAMPLE_PDF = "%PDF-1.1\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 320 200]/Contents 4 0 R>>endobj\n4 0 obj<</Length 48>>stream\n0.85 0.93 0.88 rg\n20 20 280 160 re f\nendstream\nendobj\ntrailer<</Root 1 0 R>>\n%%EOF";

const SAMPLE: Doc[] = [
  {
    id: "sample-pricing",
    title: "Sample price sheet",
    category: "Pricing",
    audience: "office",
    description: "Fictional rates for the demo library.",
    versions: [{ id: "sample-pricing-v1", label: "v1.0", fileName: "sample-price-sheet.pdf", notes: "First sample", uploadedAt: "2026-12-02T16:00:00-05:00", current: true, storagePath: "" }],
  },
  {
    id: "sample-tutorial",
    title: "How a canvass stop works",
    category: "Tutorial",
    audience: "everyone",
    description: "A short walkthrough for the field.",
    versions: [
      { id: "sample-tutorial-v2", label: "v1.1", fileName: "canvass-stop.pdf", notes: "Added the photo step", uploadedAt: "2026-12-02T18:30:00-05:00", current: true, storagePath: "" },
      { id: "sample-tutorial-v1", label: "v1.0", fileName: "canvass-stop.pdf", notes: "First draft", uploadedAt: "2026-11-20T10:00:00-05:00", current: false, storagePath: "" },
    ],
  },
];

function missingTable(message: string): boolean {
  return /relation|schema cache|could not find|wo_platforms|library_documents/i.test(message);
}

export function LibraryScreen() {
  const { session, demo } = useSession();
  const [docs, setDocs] = useState<Doc[]>(demo ? SAMPLE : []);
  const [notice, setNotice] = useState(demo ? "Sample library. Sign in to see the tenant documents." : "");
  const [openId, setOpenId] = useState<string | null>(null);
  const [blobUrl, setBlobUrl] = useState("");
  const [role, setRole] = useState(demo ? "owner" : "");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Tutorial");
  const [audience, setAudience] = useState("owner_admin");

  useEffect(() => {
    if (demo || !session) {
      setDocs(SAMPLE);
      setNotice("Sample library. Sign in to see the tenant documents.");
      return;
    }
    const client = getSupabase();
    loadMembership(client).then((member) => setRole(member?.role ?? "")).catch(() => setRole(""));
    client.from("library_documents").select("id, title, category, audience, description, sort_order").is("deleted_at", null).order("sort_order")
      .then(async ({ data, error }) => {
        if (error) {
          setDocs(SAMPLE);
          setNotice(missingTable(error.message) ? "Apply docs/migrations/v108_library_and_platforms.sql to turn on the library." : error.message);
          return;
        }
        const ids = (data ?? []).map((row) => String(row.id));
        const versions = ids.length
          ? await client.from("library_document_versions").select("id, document_id, version_label, file_name, notes, uploaded_at, is_current, storage_path").in("document_id", ids)
          : { data: [], error: null };
        if (versions.error) {
          setNotice(versions.error.message);
        }
        const grouped = new Map<string, Version[]>();
        for (const row of versions.data ?? []) {
          const list = grouped.get(String(row.document_id)) ?? [];
          list.push({
            id: String(row.id),
            label: String(row.version_label),
            fileName: String(row.file_name),
            notes: String(row.notes ?? ""),
            uploadedAt: String(row.uploaded_at),
            current: row.is_current === true,
            storagePath: String(row.storage_path ?? ""),
          });
          grouped.set(String(row.document_id), list);
        }
        setDocs((data ?? []).map((row) => ({
          id: String(row.id),
          title: String(row.title),
          category: String(row.category),
          audience: String(row.audience),
          description: String(row.description ?? ""),
          versions: (grouped.get(String(row.id)) ?? []).sort((a, b) => Number(b.current) - Number(a.current)),
        })));
        setNotice("");
      });
  }, [demo, session]);

  const canEdit = role === "owner" || role === "admin";
  const categories = [...new Set(docs.map((doc) => doc.category))];

  async function openVersion(doc: Doc, version: Version) {
    setOpenId(version.id);
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    if (version.id.startsWith("sample-") || !session || demo) {
      const blob = new Blob([SAMPLE_PDF], { type: "application/pdf" });
      setBlobUrl(URL.createObjectURL(blob));
      return;
    }
    if (version.storagePath) {
      const signed = await getSupabase().storage.from("field-media").createSignedUrl(version.storagePath, 60 * 60);
      if (signed.data?.signedUrl) {
        setBlobUrl(signed.data.signedUrl);
        return;
      }
    }
    const file = await getSupabase().rpc("get_library_file", { version_id: version.id });
    if (file.error || !file.data) {
      setNotice(file.error?.message || "This version has no file yet.");
      return;
    }
    const binary = atob(String(file.data));
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    setBlobUrl(URL.createObjectURL(new Blob([bytes], { type: "application/pdf" })));
    void doc;
  }

  return (
    <div>
      <PageHeader eyebrow="Field Ops Max" title="Reference / Tutorials" description="Pricing sheets, canvass notes, and how-to files. You only see what your role allows." />
      {notice ? <p className="mb-3 max-w-[720px] rounded-xl bg-[#f3e6c8] px-3 py-2 text-sm">{notice}</p> : null}
      {categories.map((category) => (
        <section key={category} className="mb-6 max-w-[720px]">
          <h2 className="text-lg font-semibold">{category}</h2>
          <ul className="mt-2 space-y-2">
            {docs.filter((doc) => doc.category === category).map((doc) => {
              const current = doc.versions.find((version) => version.current) ?? doc.versions[0];
              return (
                <li key={doc.id} className="rounded-2xl border border-border bg-card px-3 py-3">
                  <button type="button" className="text-left" onClick={() => current && void openVersion(doc, current)}>
                    <span className="block font-medium">{doc.title}</span>
                    <span className="block text-sm text-muted-foreground">{doc.description}</span>
                  </button>
                  {openId && doc.versions.some((version) => version.id === openId) && blobUrl ? (
                    <div className="mt-3">
                      <iframe title={doc.title} src={blobUrl} className="h-72 w-full rounded-xl border border-[#5c564c] bg-white" />
                      <a className="mt-2 inline-flex h-10 items-center rounded-lg border border-[#5c564c] bg-white px-3 text-sm" href={blobUrl} download={current?.fileName || "document.pdf"}>Download</a>
                    </div>
                  ) : null}
                  {canEdit && session && !demo ? (
                    <label className="mt-2 block text-sm">
                      Upload new version
                      <input className="mt-1 block w-full text-sm" type="file" accept="application/pdf" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file && current) void uploadVersion(doc, file); }} />
                    </label>
                  ) : null}
                  <details className="mt-2">
                    <summary className="cursor-pointer text-sm">Versions</summary>
                    <ul className="mt-2 space-y-1 text-sm">
                      {doc.versions.map((version) => (
                        <li key={version.id}>
                          <button type="button" className="underline" onClick={() => void openVersion(doc, version)}>{version.label}</button>
                          {" · "}{formatEt(version.uploadedAt)}{version.notes ? ` · ${version.notes}` : ""}
                        </li>
                      ))}
                    </ul>
                  </details>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {canEdit && session && !demo ? (
        <form className="grid max-w-[720px] gap-2 rounded-2xl border border-border bg-card p-3" onSubmit={(event) => { event.preventDefault(); void addDocument(); }}>
          <h2 className="font-semibold">Add document</h2>
          <Label htmlFor="lib-title">Title</Label>
          <Input id="lib-title" value={title} onChange={(event) => setTitle(event.target.value)} className="h-11" required />
          <Label htmlFor="lib-cat">Category</Label>
          <Input id="lib-cat" value={category} onChange={(event) => setCategory(event.target.value)} className="h-11" />
          <Label htmlFor="lib-aud">Who can see it</Label>
          <select id="lib-aud" value={audience} onChange={(event) => setAudience(event.target.value)} className="h-11 rounded-lg px-2">
            <option value="everyone">Everyone</option>
            <option value="office">Office</option>
            <option value="owner_admin">Owner and admin</option>
          </select>
          <Button type="submit" className="h-11">Add document</Button>
          <p className="text-sm text-muted-foreground">Upload new version from a document after it exists. Files go to the private field-media bucket.</p>
        </form>
      ) : null}
    </div>
  );

  async function uploadVersion(doc: Doc, file: File) {
    const client = getSupabase();
    const member = await loadMembership(client);
    if (!member) return;
    const versionId = crypto.randomUUID();
    const path = `${member.tenantId}/library/${doc.id}/${versionId}.pdf`;
    const uploaded = await client.storage.from("field-media").upload(path, file, { contentType: file.type || "application/pdf", upsert: false });
    if (uploaded.error) {
      setNotice(uploaded.error.message);
      return;
    }
    await client.from("library_document_versions").update({ is_current: false }).eq("document_id", doc.id);
    const inserted = await client.from("library_document_versions").insert({
      id: versionId,
      tenant_id: member.tenantId,
      document_id: doc.id,
      version_label: "v next",
      file_name: file.name,
      mime_type: file.type || "application/pdf",
      size_bytes: file.size,
      storage_path: path,
      notes: "",
      is_current: true,
    });
    if (inserted.error) setNotice(inserted.error.message);
  }

  async function addDocument() {
    const client = getSupabase();
    const member = await loadMembership(client);
    if (!member) return;
    const id = crypto.randomUUID();
    const inserted = await client.from("library_documents").insert({
      id,
      tenant_id: member.tenantId,
      title,
      category,
      audience,
      description: "",
    });
    if (inserted.error) {
      setNotice(inserted.error.message);
      return;
    }
    setTitle("");
    setDocs((current) => [...current, { id, title, category, audience, description: "", versions: [] }]);
  }
}
