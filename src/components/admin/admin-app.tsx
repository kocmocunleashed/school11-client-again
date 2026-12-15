"use client";

/* eslint-disable @next/next/no-img-element */
import {
  LogOut,
  RotateCcw,
  Save,
  Trash2,
} from "lucide-react";
import { SchoolBrand } from "@/components/site/school-brand";
import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { defaultSiteCopy, siteCopyLabels, type SiteCopy } from "@/lib/site-copy";
import type { HallRecord } from "@/types/database";
import type { NewsCategory } from "@/types/database";
import { adminApi as liveApi } from "@/lib/admin/api";
import { emptyAdminData, type AdminData, type AdminRequest } from "@/lib/admin/contracts";
import type { MockAdminRequest } from "@/lib/admin/mock-database";
import { parseCsv, toCsv } from "@/lib/admin/csv";
import { compressImageToWebp, type ImageUploadKind } from "@/lib/admin/upload";
import { writableFieldNames, type Resource } from "@/lib/admin-validation";
import { CalendarManager } from "./calendar-manager";
import { youtubeVideoUrl } from "@/lib/podcast-data";
import { adminNav, type AdminPage } from "./navigation";

type Toast = { kind: "success" | "error"; text: string } | null;

function cleanAdminRecord(resource: string, record: Record<string, unknown>) {
  if (!(resource in writableFieldNames)) return record;
  const allowed = new Set<string>(writableFieldNames[resource as Resource]);
  const cleaned: Record<string, unknown> = {};
  if (typeof record.id === "string") cleaned.id = record.id;
  for (const [key, value] of Object.entries(record)) {
    if (allowed.has(key)) cleaned[key] = value;
  }
  return cleaned;
}

export function AdminApp({ page = "dashboard", mockRequest }: { page?: AdminPage; mockRequest?: MockAdminRequest }) {
  const router = useRouter();
  const mode = mockRequest ? "mock" : "live";
  const request: AdminRequest = mockRequest || liveApi;
  const [data, setData] = useState<AdminData>(emptyAdminData);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [toast, setToast] = useState<Toast>(null);

  const notify = (next: Toast) => {
    setToast(next);
    window.setTimeout(() => setToast(null), 2600);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const session = await request<{ authenticated: boolean }>("/api/admin/me");
      if (!session.authenticated) {
        router.replace("/admin/login");
        return;
      }
    } catch {
      router.replace("/admin/login");
      return;
    }

    try {
      setData(await request<AdminData>("/api/admin/bootstrap"));
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Мэдээлэл ачаалж чадсангүй.");
    } finally {
      setLoading(false);
    }
  }, [request, router]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => { void load(); });
    return () => cancelAnimationFrame(frame);
  }, [load]);

  const go = (next: AdminPage) => {
    const base = mode === "mock" ? "/admin/mock" : "/admin";
    router.push(next === "dashboard" ? base : `${base}/${next}`);
  };

  const save = async (resource: string, record: Record<string, unknown>) => {
    try {
      await request(`/api/admin/save/${resource}`, { method: "POST", body: JSON.stringify(cleanAdminRecord(resource, record)) });
    } catch (error) {
      notify({ kind: "error", text: error instanceof Error ? error.message : "Хадгалж чадсангүй." });
      throw error;
    }
    notify({ kind: "success", text: "Хадгаллаа" });
    await load();
  };

  const remove = async (resource: string, id: string) => {
    if (!confirm("Энэ мэдээллийг устгах уу?")) return;
    await request(`/api/admin/delete/${resource}/${id}`, { method: "DELETE" });
    notify({ kind: "success", text: "Устгалаа" });
    await load();
  };

  const resetDemo = async () => {
    if (!mockRequest || !confirm("Туршилтын бүх мэдээллийг анхны төлөвт оруулах уу?")) return;
    await mockRequest.reset();
    router.replace("/admin/mock");
    await load();
    notify({ kind: "success", text: "Анхны төлөвт орууллаа" });
  };

  return (
    <div className="admin-shell grid min-h-svh grid-cols-[260px_minmax(0,1fr)] bg-school-paper text-school-ink [@media(max-width:980px)]:grid-cols-1 [@media(max-width:980px)]:grid-rows-[auto_1fr]">
      <aside className="admin-sidebar">
        <div className="admin-brand"><SchoolBrand /></div>
        <nav aria-label="Удирдлагын цэс">
          {adminNav.map(([id, Icon, label]) => (
            <button key={id} aria-current={page === id ? "page" : undefined} onClick={() => go(id)}>
              <Icon size={18} /> {label}
            </button>
          ))}
        </nav>
        <select className="admin-section-select" aria-label="Удирдлагын цэс" value={page}
          onChange={event => go(event.target.value as AdminPage)}>
          {adminNav.map(([id, , label]) => <option key={id} value={id}>{label}</option>)}
        </select>
        <button className="admin-logout" title={mode === "mock" ? "Туршилтаас гарах" : "Гарах"} onClick={async () => {
          if (mode === "mock") { router.push("/"); return; }
          await request("/api/admin/logout", { method: "POST" });
          router.replace("/admin/login");
        }}><LogOut size={18} /> <span>{mode === "mock" ? "Туршилтаас гарах" : "Гарах"}</span></button>
      </aside>
      <main className="admin-main relative min-w-0 overflow-x-auto p-[clamp(1.2rem,3vw,2.5rem)] [@media(max-width:700px)]:p-4">
        {mode === "mock" ? <div className="admin-demo-bar mb-6 flex items-center justify-between gap-4 border border-solid border-[#e9c65f] bg-[#fff8df] px-4 py-3 text-[#5c4810] [@media(max-width:700px)]:flex-col [@media(max-width:700px)]:items-stretch" role="status"><span><strong>Туршилтын хувилбар</strong> Өөрчлөлт зөвхөн энэ хөтөчид хадгалагдана.</span><button type="button" onClick={resetDemo}><RotateCcw size={16} /> Анхны төлөвт оруулах</button></div> : null}
        {toast && <div className={`admin-toast ${toast.kind}`} role="status" aria-live="polite">{toast.text}</div>}
        {loading && <div className="admin-loading border border-solid border-school-line bg-white p-[1.3rem]">Ачаалж байна…</div>}
        {!loading && loadError && <div className="admin-loading border border-solid border-school-line bg-white p-[1.3rem]">{loadError}</div>}
        {!loading && !loadError && page === "dashboard" && <Dashboard go={go} />}
        {!loading && !loadError && page === "news" && <NewsManager data={data} save={save} remove={remove} reload={load} notify={notify} request={request} />}
        {!loading && !loadError && page === "teachers" && <TeachersManager data={data} save={save} remove={remove} notify={notify} request={request} />}
        {!loading && !loadError && page === "calendar" && <CalendarManager events={data.events || []} save={save} remove={remove} />}
        {!loading && !loadError && page === "landing-timeline" && <LandingTimelineManager data={data} save={save} remove={remove} notify={notify} request={request} />}
        {!loading && !loadError && page === "podcasts" && <PodcastManager data={data} save={save} request={request} notify={notify} reload={load} />}
        {!loading && !loadError && page === "achievements" && <AchievementsManager data={data} save={save} remove={remove} notify={notify} request={request} />}
        {!loading && !loadError && page === "courses" && <CoursesManager data={data} save={save} remove={remove} />}
        {!loading && !loadError && page === "applications" && <ApplicationsManager data={data} save={save} remove={remove} reload={load} notify={notify} request={request} />}
        {!loading && !loadError && page === "hall-of-fame" && <HallManager data={data} save={save} remove={remove} notify={notify} request={request} />}
        {!loading && !loadError && page === "settings" && <SettingsManager data={data} save={save} notify={notify} request={request} />}
      </main>
    </div>
  );
}

function Dashboard({ go }: { go: (page: AdminPage) => void }) {
  return (
    <section>
      <AdminTitle title="Удирдлагын самбар" action={null} />
      <div className="admin-card-grid">
        {adminNav.slice(1).map(([id, Icon, label]) => (
          <button className="admin-card-link" key={id} onClick={() => go(id)}>
            <Icon /> <strong>{label}</strong>
          </button>
        ))}
      </div>
    </section>
  );
}

function AdminTitle({ title, action }: { title: string; action: ReactNode }) {
  return <div className="admin-title"><h1>{title}</h1>{action}</div>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="admin-field grid gap-[.35rem]"><span>{label}</span>{children}</label>;
}

function normalizeImageLink(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";

  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:") throw new Error("Зөвхөн HTTPS холбоос оруулна уу.");
    return url.toString();
  } catch {
    throw new Error("Зургийн зөв HTTPS холбоос оруулна уу.");
  }
}

function UploadField({ label, bucket, prefix, value, circular, imageKind = bucket === "teacher-photos" ? "portrait" : bucket === "site-assets" ? "hero" : "image", successMessage = "Файлыг орууллаа.", linkLabel = "Одоогийн файл", onChange, onLinkChange, notify, request }: { label: string; bucket: string; prefix: string; value?: string | null; circular?: boolean; imageKind?: ImageUploadKind; successMessage?: string | null; linkLabel?: string; onChange: (url: string) => void | Promise<void>; onLinkChange?: (url: string) => void | Promise<void>; notify: (toast: Toast) => void; request: AdminRequest }) {
  const [preview, setPreview] = useState(value || "");
  const [linkValue, setLinkValue] = useState(value || "");
  const [uploading, setUploading] = useState(false);
  const previewObjectUrl = useRef<string | null>(null);
  const isDocumentBucket = bucket === "documents";
  const allowLinkInput = !isDocumentBucket;

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (previewObjectUrl.current) {
        URL.revokeObjectURL(previewObjectUrl.current);
        previewObjectUrl.current = null;
      }
      setPreview(value || "");
      setLinkValue(value || "");
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);

  useEffect(() => () => {
    if (previewObjectUrl.current) URL.revokeObjectURL(previewObjectUrl.current);
  }, []);

  const setObjectPreview = (file: File) => {
    if (previewObjectUrl.current) URL.revokeObjectURL(previewObjectUrl.current);
    previewObjectUrl.current = URL.createObjectURL(file);
    setPreview(previewObjectUrl.current);
  };

  const setRemotePreview = (url: string) => {
    if (previewObjectUrl.current) {
      URL.revokeObjectURL(previewObjectUrl.current);
      previewObjectUrl.current = null;
    }
    setPreview(url);
    setLinkValue(url);
  };

  const applyLink = async () => {
    try {
      const url = normalizeImageLink(linkValue);
      if (previewObjectUrl.current) {
        URL.revokeObjectURL(previewObjectUrl.current);
        previewObjectUrl.current = null;
      }
      setPreview(url);
      setLinkValue(url);
      await (onLinkChange || onChange)(url);
      notify({ kind: "success", text: url ? "Зургийн холбоосыг орууллаа. Өөрчлөлтөө хадгална уу." : "Зургийг хаслаа. Өөрчлөлтөө хадгална уу." });
    } catch (error) {
      notify({ kind: "error", text: error instanceof Error ? error.message : "Зургийн холбоос буруу байна." });
    }
  };

  return (
    <fieldset className="upload-field admin-field m-0 grid min-w-0 gap-[.6rem] border-0 p-0">
      <legend>{label}</legend>
      {preview && (isDocumentBucket
        ? <a href={preview} target="_blank" rel="noreferrer">{linkLabel}</a>
        : <img className={circular ? "upload-preview circle" : "upload-preview"} src={preview} alt="Оруулсан файлын урьдчилсан харагдац" />)}
      {allowLinkInput && (
        <div className="upload-link-row grid grid-cols-[minmax(0,1fr)_auto] gap-2 [@media(max-width:700px)]:grid-cols-1">
          <input type="url" aria-label={`${label} — холбоос`} value={linkValue} placeholder="https://example.com/photo.jpg" onChange={event => setLinkValue(event.target.value)} />
          <button type="button" onClick={applyLink}>Холбоос ашиглах</button>
        </div>
      )}
      <input type="file" aria-label={`${label} — файл`} accept={isDocumentBucket ? "application/pdf" : "image/jpeg,image/png,image/webp"} onChange={async event => {
        const file = event.target.files?.[0];
        if (!file) return;
        setUploading(true);
        try {
          const uploadFile = isDocumentBucket ? file : await compressImageToWebp(file, imageKind);
          if (!isDocumentBucket) setObjectPreview(uploadFile);
          const form = new FormData();
          form.append("file", uploadFile);
          form.append("prefix", prefix);
          const result = await request<{ publicUrl: string }>(`/api/admin/upload/${bucket}`, { method: "POST", body: form });
          await onChange(result.publicUrl);
          setRemotePreview(result.publicUrl);
          if (successMessage) notify({ kind: "success", text: successMessage });
        } catch (error) {
          notify({ kind: "error", text: error instanceof Error ? error.message : "Файл оруулж чадсангүй." });
        } finally {
          setUploading(false);
        }
      }} />
      {uploading && <small role="status">Оруулж байна…</small>}
    </fieldset>
  );
}

function NewsManager({ data, save, remove, reload, notify, request }: { data: AdminData; save: (r: string, v: Record<string, unknown>) => Promise<void>; remove: (r: string, id: string) => Promise<void>; reload: () => Promise<void>; notify: (toast: Toast) => void; request: AdminRequest }) {
  const blank = { title_mn: "", category_id: data.categories[0]?.id || "", author_name: "Сургуулийн захиргаа", author_role: "Захиргаа", read_time_min: 3, cover_image_url: "", excerpt_mn: "", body_mn: "", tags: [], is_featured: false, is_published: false, published_at: new Date().toISOString() };
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  return (
    <section>
      <AdminTitle title="Мэдээ" action={<button className="admin-primary" onClick={() => setEditing(blank)}>Мэдээ нэмэх</button>} />
      <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Гарчиг</th><th>Ангилал</th><th>Төлөв</th><th>Огноо</th><th scope="col"><span className="sr-only">Үйлдэл</span></th></tr></thead><tbody>
        {data.news.map(item => <tr key={item.id}><td>{item.title_mn}</td><td>{item.category?.name_mn}</td><td><button className="mini" onClick={async () => { await request(`/api/admin/toggle-news/${item.id}`, { method: "POST", body: JSON.stringify({ is_published: !item.is_published }) }); await reload(); }}>{item.is_published ? "Нийтэлсэн" : "Ноорог"}</button></td><td>{item.published_at?.slice(0, 10)}</td><td><button onClick={() => setEditing(item as unknown as Record<string, unknown>)}>Засах</button><button className="admin-danger" onClick={() => remove("news", item.id)}>Устгах</button></td></tr>)}
      </tbody></table></div>
      {editing && <NewsForm record={editing} categories={data.categories} onCancel={() => setEditing(null)} onSave={async record => { await save("news", record); setEditing(null); }} notify={notify} request={request} />}
    </section>
  );
}

function NewsForm({ record, categories, onSave, onCancel, notify, request }: { record: Record<string, unknown>; categories: NewsCategory[]; onSave: (record: Record<string, unknown>) => Promise<void>; onCancel: () => void; notify: (toast: Toast) => void; request: AdminRequest }) {
  const [form, setForm] = useState(record);
  const [saving, setSaving] = useState(false);
  const set = (key: string, value: unknown) => setForm(prev => ({ ...prev, [key]: value }));
  return <form className="admin-form" onSubmit={async event => { event.preventDefault(); setSaving(true); await onSave({ ...form, tags: String(form.tags || "").split(",").map(t => t.trim()).filter(Boolean) }); setSaving(false); }}>
    <Field label="Гарчиг"><input value={String(form.title_mn || "")} onChange={e => set("title_mn", e.target.value)} required /></Field>
    <Field label="Ангилал"><select value={String(form.category_id || "")} onChange={e => set("category_id", e.target.value)}>{categories.map(c => <option key={c.id} value={c.id}>{c.name_mn}</option>)}</select></Field>
    <div className="admin-two grid grid-cols-2 gap-[1.2rem] [@media(max-width:700px)]:grid-cols-1"><Field label="Нийтлэгчийн нэр"><input value={String(form.author_name || "")} onChange={e => set("author_name", e.target.value)} /></Field><Field label="Албан тушаал"><input value={String(form.author_role || "")} onChange={e => set("author_role", e.target.value)} /></Field></div>
    <Field label="Унших хугацаа (минут)"><input type="number" value={Number(form.read_time_min || 3)} onChange={e => set("read_time_min", Number(e.target.value))} /></Field>
    <UploadField label="Нүүр зураг" bucket="news-images" prefix="news" value={String(form.cover_image_url || "")} onChange={url => set("cover_image_url", url)} notify={notify} request={request} />
    <Field label="Товч агуулга"><textarea value={String(form.excerpt_mn || "")} onChange={e => set("excerpt_mn", e.target.value)} /></Field>
    <Field label="Нийтлэл"><textarea className="large" value={String(form.body_mn || "")} onChange={e => set("body_mn", e.target.value)} /></Field>
    <Field label="Шошго"><input value={Array.isArray(form.tags) ? form.tags.join(", ") : String(form.tags || "")} onChange={e => set("tags", e.target.value)} /></Field>
    <label><input type="checkbox" checked={Boolean(form.is_featured)} onChange={e => set("is_featured", e.target.checked)} /> Онцлох</label>
    <label><input type="checkbox" checked={Boolean(form.is_published)} onChange={e => set("is_published", e.target.checked)} /> Нийтлэх</label>
    <div className="admin-actions"><button type="button" onClick={onCancel}>Цуцлах</button><button className="admin-primary" disabled={saving}><Save size={16} /> {saving ? "Хадгалж байна…" : "Хадгалах"}</button></div>
  </form>;
}

function PodcastManager({ data, save, request, notify, reload }: { data: AdminData; save: (r: string, v: Record<string, unknown>) => Promise<void>; request: AdminRequest; notify: (toast: Toast) => void; reload: () => Promise<void> }) {
  const [form, setForm] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (key: string, value: unknown) => setForm(previous => ({ ...previous, [key]: value }));
  if (data.podcastsReady === false) return <section><AdminTitle title="Подкаст" action={null} /><p role="alert">Supabase SQL Editor дээр 20260909010000_podcasts.sql шинэчлэлийг ажиллуулаад хуудсыг дахин ачаална уу.</p></section>;
  return <section>
    <AdminTitle title="Подкаст" action={<button className="admin-primary" disabled={busy} onClick={() => { setError(""); setForm({ title_mn: "", channel_name: "", youtube_url: "", thumbnail_url: "", channel_logo_url: "", display_order: 0, is_published: false }); }}>Подкаст нэмэх</button>} />
    <div className="admin-list">{data.podcasts.toSorted((a, b) => a.display_order - b.display_order).map(item => <button type="button" disabled={busy} key={item.id} onClick={() => { setError(""); setForm({ ...item }); }}><strong>{item.title_mn}</strong><span>{item.channel_name} · {item.is_published ? "Нийтлэгдсэн" : "Ноорог"} · {item.display_order}</span></button>)}</div>
    {!data.podcasts.length && <p>Подкаст хараахан нэмэгдээгүй байна.</p>}
    {form && <form className="admin-form" onSubmit={async event => {
      event.preventDefault(); setError("");
      const url = youtubeVideoUrl(String(form.youtube_url || ""));
      if (!url) { setError("YouTube видеоны зөв HTTPS холбоос оруулна уу."); return; }
      setBusy(true);
      try { await save("podcasts", { ...form, youtube_url: url }); setForm(null); }
      catch (cause) { setError(cause instanceof Error ? cause.message : "Хадгалж чадсангүй."); }
      finally { setBusy(false); }
    }}>
      <fieldset disabled={busy} style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: "1rem" }}>
        <Field label="Дугаарын гарчиг"><input required maxLength={200} value={String(form.title_mn || "")} onChange={event => set("title_mn", event.target.value)} /></Field>
        <Field label="Сувгийн нэр"><input required maxLength={120} value={String(form.channel_name || "")} onChange={event => set("channel_name", event.target.value)} /></Field>
        <Field label="YouTube холбоос"><input required type="url" maxLength={2000} placeholder="https://www.youtube.com/watch?v=…" value={String(form.youtube_url || "")} onChange={event => set("youtube_url", event.target.value)} /></Field>
        <UploadField label="Нүүр зураг (заавал биш)" bucket="news-images" prefix="news" value={String(form.thumbnail_url || "")} onChange={url => set("thumbnail_url", url)} notify={notify} request={request} />
        <p>Зураг оруулаагүй бол YouTube видеоны нүүр зургийг ашиглана.</p>
        <UploadField label="Сувгийн лого (заавал биш)" bucket="news-images" prefix="news" circular imageKind="logo" value={String(form.channel_logo_url || "")} onChange={url => set("channel_logo_url", url)} notify={notify} request={request} />
        <Field label="Харагдах дараалал (бага тоо эхэнд)"><input required type="number" min={0} max={10000} value={Number(form.display_order || 0)} onChange={event => set("display_order", Number(event.target.value))} /></Field>
        <label><input type="checkbox" checked={Boolean(form.is_published)} onChange={event => set("is_published", event.target.checked)} /> Нийтлэх</label>
        {error && <p role="alert">{error}</p>}
        <div className="admin-actions">
          <button type="button" onClick={() => setForm(null)}>Болих</button>
          {Boolean(form.id) && <button type="button" onClick={async () => {
            if (!confirm("Энэ подкастыг устгах уу?")) return;
            setBusy(true); setError("");
            try { await request(`/api/admin/delete/podcasts/${form.id}`, { method: "DELETE" }); setForm(null); await reload(); notify({ kind: "success", text: "Устгалаа" }); }
            catch (cause) { setError(cause instanceof Error ? cause.message : "Устгаж чадсангүй."); }
            finally { setBusy(false); }
          }}>Устгах</button>}
          <button className="admin-primary">{busy ? "Хадгалж байна…" : "Хадгалах"}</button>
        </div>
      </fieldset>
    </form>}
  </section>;
}

function LandingTimelineManager({ data, save, remove, notify, request }: { data: AdminData; save: (r: string, v: Record<string, unknown>) => Promise<void>; remove: (r: string, id: string) => Promise<void>; notify: (toast: Toast) => void; request: AdminRequest }) {
  const [form, setForm] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (key: string, value: unknown) => setForm(previous => ({ ...previous, [key]: value }));
  if (data.landingTimelineReady === false) return <section><AdminTitle title="Нүүр хуудасны түүх" action={null} /><p role="alert">Энэ хэсгийг ашиглахын өмнө 20260909000000_independent_landing_timeline.sql өгөгдлийн сангийн шинэчлэлийг ажиллуулна уу.</p></section>;
  return <section><AdminTitle title="Нүүр хуудасны түүх" action={<button className="admin-primary" onClick={() => { setError(""); setForm({ year: new Date().getFullYear(), highlight_mn: "", description_mn: "", image_url: "", is_milestone: true, is_published: false, display_order: 0 }); }}>Үйл явдал нэмэх</button>} />
    <div className="admin-list">{data.landingTimeline.map(item => <button type="button" key={item.id} onClick={() => { setError(""); setForm({ ...item }); }}><strong>{item.year} · {item.highlight_mn}</strong><span>{item.is_published ? "Нийтлэгдсэн" : "Ноорог"}</span></button>)}</div>
    {!data.landingTimeline.length && <p>Үйл явдал хараахан нэмэгдээгүй байна.</p>}
    {form && <form className="admin-form" onSubmit={async event => { event.preventDefault(); setBusy(true); setError(""); try { await save("landingTimeline", form); setForm(null); } catch (cause) { setError(cause instanceof Error ? cause.message : "Хадгалж чадсангүй."); } finally { setBusy(false); } }}>
      <Field label="Он"><input required type="number" min={1900} max={2200} value={Number(form.year)} onChange={event => set("year", Number(event.target.value))} /></Field>
      <Field label="Гарчиг"><input required maxLength={200} value={String(form.highlight_mn || "")} onChange={event => set("highlight_mn", event.target.value)} /></Field>
      <Field label="Тайлбар"><textarea maxLength={3000} value={String(form.description_mn || "")} onChange={event => set("description_mn", event.target.value)} /></Field>
      <UploadField label="Зураг" bucket="achievement-images" prefix="years" value={String(form.image_url || "")} onChange={url => set("image_url", url)} notify={notify} request={request} />
      <Field label="Ижил онтой үйл явдлын эрэмбэ"><input type="number" min={0} max={10000} value={Number(form.display_order || 0)} onChange={event => set("display_order", Number(event.target.value))} /></Field>
      <label><input type="checkbox" checked={Boolean(form.is_published)} onChange={event => set("is_published", event.target.checked)} /> Нийтлэх</label>
      {error && <p role="alert">{error}</p>}
      <div className="admin-actions"><button type="button" disabled={busy} onClick={() => setForm(null)}>Болих</button>{Boolean(form.id) && <button type="button" disabled={busy} onClick={async () => { setBusy(true); try { await remove("landingTimeline", String(form.id)); } catch { setError("Устгаж чадсангүй."); } finally { setBusy(false); } }}>Устгах</button>}<button className="admin-primary" disabled={busy}>{busy ? "Хадгалж байна…" : "Хадгалах"}</button></div>
    </form>}
  </section>;
}

function TeachersManager({ data, save, remove, notify, request }: { data: AdminData; save: (r: string, v: Record<string, unknown>) => Promise<void>; remove: (r: string, id: string) => Promise<void>; notify: (toast: Toast) => void; request: AdminRequest }) {
  const blank = { name_mn: "", subject_mn: "", years_exp: 0, bio_mn: "", photo_url: "", is_featured: true, is_active: true, display_order: data.teachers.length + 1 };
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  return <section><AdminTitle title="Удирдлагын баг" action={<button className="admin-primary" onClick={() => setEditing(blank)}>Гишүүн нэмэх</button>} /><p>«Бидний тухай» хуудсанд идэвхтэй захирал, менежер, нийгмийн ажилтан, эрхлэгч харагдана.</p>
    <div className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4">{data.teachers.map(t => <button key={t.id} className="teacher-admin-card" onClick={() => setEditing(t as unknown as Record<string, unknown>)}><div>{t.photo_url ? <img src={t.photo_url} alt={`${t.name_mn} багшийн зураг`} /> : t.name_mn.slice(0, 2)}</div><strong>{t.name_mn}</strong><span>{t.subject_mn}</span></button>)}</div>
    {editing && <TeacherForm record={editing} onCancel={() => setEditing(null)} onDelete={() => editing.id && remove("teachers", String(editing.id))} onSave={async record => { await save("teachers", record); setEditing(null); }} notify={notify} request={request} />}
  </section>;
}

function TeacherForm({ record, onSave, onCancel, onDelete, notify, request }: { record: Record<string, unknown>; onSave: (record: Record<string, unknown>) => Promise<void>; onCancel: () => void; onDelete: () => void; notify: (toast: Toast) => void; request: AdminRequest }) {
  const [form, setForm] = useState<Record<string, unknown>>(record);
  const set = (key: string, value: unknown) => setForm(prev => ({ ...prev, [key]: value }));
  const savePhoto = async (url: string) => {
    const next: Record<string, unknown> = { ...form, photo_url: url };
    if (next.id) {
      await request("/api/admin/save/teachers", { method: "POST", body: JSON.stringify(cleanAdminRecord("teachers", next)) });
      notify({ kind: "success", text: "Зургийг хадгаллаа." });
    }
    setForm(next);
  };

  return <form className="admin-form" onSubmit={async e => { e.preventDefault(); await onSave(form); }}>
    <Field label="Овог, нэр"><input value={String(form.name_mn || "")} onChange={e => set("name_mn", e.target.value)} required /></Field>
    <Field label="Албан тушаал"><input list="management-roles" value={String(form.subject_mn || "")} onChange={e => set("subject_mn", e.target.value)} required /><datalist id="management-roles"><option value="Захирал" /><option value="Сургалтын менежер" /><option value="Нийгмийн ажилтан" /><option value="Захиргаа, аж ахуйн менежер" /><option value="Эрхлэгч" /></datalist></Field>
    <Field label="Ажилласан жил"><input type="number" value={Number(form.years_exp || 0)} onChange={e => set("years_exp", Number(e.target.value))} /></Field>
    <Field label="Танилцуулга"><textarea value={String(form.bio_mn || "")} onChange={e => set("bio_mn", e.target.value)} /></Field>
    <UploadField label="Зураг" bucket="teacher-photos" prefix="teachers" circular value={String(form.photo_url || "")} successMessage={form.id ? null : "Файлыг орууллаа. Өөрчлөлтөө хадгална уу."} onChange={savePhoto} onLinkChange={url => set("photo_url", url)} notify={notify} request={request} />
    <label><input type="checkbox" checked={form.is_active !== false} onChange={e => set("is_active", e.target.checked)} /> Идэвхтэй</label>
    <Field label="Эрэмбэ"><input type="number" value={Number(form.display_order || 0)} onChange={e => set("display_order", Number(e.target.value))} /></Field>
    <div className="admin-actions"><button type="button" onClick={onCancel}>Цуцлах</button>{Boolean(form.id) && <button type="button" className="admin-danger" onClick={onDelete}><Trash2 size={16} /> Устгах</button>}<button className="admin-primary">Хадгалах</button></div>
  </form>;
}

function AchievementsManager({ data, save, remove, notify, request }: { data: AdminData; save: (r: string, v: Record<string, unknown>) => Promise<void>; remove: (r: string, id: string) => Promise<void>; notify: (toast: Toast) => void; request: AdminRequest }) {
  const [yearForm, setYearForm] = useState<Record<string, unknown>>({ year: new Date().getFullYear(), highlight_mn: "", description_mn: "", is_milestone: false });
  const [selectedYear, setSelectedYear] = useState(data.years[0]?.id || "");
  const [achievement, setAchievement] = useState<Record<string, unknown>>({ year_id: selectedYear, category_id: data.achievementCategories[0]?.id || "", title_mn: "", description_mn: "" });
  const grouped = useMemo(() => {
    const groups = new Map<string, Record<string, unknown>[]>();
    for (const item of data.achievements.filter(a => a.year_id === selectedYear)) {
      const category = (item.category as { name_mn?: string } | undefined)?.name_mn || "Ангилалгүй";
      groups.set(category, [...(groups.get(category) || []), item]);
    }
    return Array.from(groups.entries());
  }, [data.achievements, selectedYear]);
  const newAchievement = () => setAchievement({ year_id: selectedYear, category_id: data.achievementCategories[0]?.id || "", title_mn: "", description_mn: "", is_published: true });

  return <section><AdminTitle title="Амжилт" action={null} />
    <div className="admin-split"><div><h2>Он жилүүд</h2><button className="admin-primary" onClick={() => setYearForm({ year: new Date().getFullYear(), highlight_mn: "", description_mn: "", is_milestone: false })}>Он нэмэх</button>
      <div className="admin-list">{data.years.map(y => <button className={selectedYear === y.id ? "active" : ""} key={y.id} onClick={() => { setYearForm(y as unknown as Record<string, unknown>); setSelectedYear(y.id); setAchievement(a => ({ ...a, year_id: y.id })); }}>{y.year} · {y.highlight_mn}<span>Засах</span></button>)}</div>
      <form className="admin-form" onSubmit={async e => { e.preventDefault(); await save("years", yearForm); }}>
        <Field label="Он"><input type="number" min={1940} max={2030} value={Number(yearForm.year || "")} onChange={e => setYearForm(f => ({ ...f, year: Number(e.target.value) }))} /></Field>
        <Field label="Онцлох үйл явдал"><input value={String(yearForm.highlight_mn || "")} onChange={e => setYearForm(f => ({ ...f, highlight_mn: e.target.value }))} /></Field>
        <Field label="Дэлгэрэнгүй тайлбар"><textarea value={String(yearForm.description_mn || "")} onChange={e => setYearForm(f => ({ ...f, description_mn: e.target.value }))} /></Field>
        <UploadField label="Зураг" bucket="achievement-images" prefix="years" value={String(yearForm.image_url || "")} onChange={url => setYearForm(f => ({ ...f, image_url: url }))} notify={notify} request={request} />
        <label><input type="checkbox" checked={Boolean(yearForm.is_milestone)} onChange={e => setYearForm(f => ({ ...f, is_milestone: e.target.checked }))} /> Түүхэн үйл явдал</label>
        <button className="admin-primary">Он хадгалах</button>
      </form></div>
      <div><h2>Тухайн жилийн амжилт</h2><Field label="Сонгосон он"><select value={selectedYear} onChange={e => { setSelectedYear(e.target.value); setAchievement(a => ({ ...a, year_id: e.target.value })); }}>{data.years.map(y => <option key={y.id} value={y.id}>{y.year}</option>)}</select></Field>
      <button className="admin-primary" type="button" onClick={newAchievement}>Амжилт нэмэх</button>
      <form className="admin-form" onSubmit={async e => { e.preventDefault(); await save("achievements", achievement); }}>
        <Field label="Ангилал сонгох"><select value={String(achievement.category_id || "")} onChange={e => setAchievement(a => ({ ...a, category_id: e.target.value }))}>{data.achievementCategories.map(c => <option key={c.id} value={c.id}>{c.name_mn}</option>)}</select></Field>
        <Field label="Гарчиг"><input value={String(achievement.title_mn || "")} onChange={e => setAchievement(a => ({ ...a, title_mn: e.target.value }))} /></Field>
        <Field label="Тайлбар"><textarea value={String(achievement.description_mn || "")} onChange={e => setAchievement(a => ({ ...a, description_mn: e.target.value }))} /></Field>
        <UploadField label="Зураг" bucket="achievement-images" prefix="achievements" value={String(achievement.image_url || "")} onChange={url => setAchievement(a => ({ ...a, image_url: url }))} notify={notify} request={request} />
        <label><input type="checkbox" checked={achievement.is_published !== false} onChange={event => setAchievement(value => ({ ...value, is_published: event.target.checked }))} /> Нийтлэх</label>
        <Field label="Эрэмбэ"><input type="number" min="0" value={Number(achievement.display_order || 0)} onChange={event => setAchievement(value => ({ ...value, display_order: Number(event.target.value) }))} /></Field>
        <button className="admin-primary">Амжилтыг хадгалах</button>
      </form>
      <div className="admin-list grouped-achievement-list">
        {grouped.length ? grouped.map(([category, records]) => (
          <section key={category}>
            <h3>{category}</h3>
            {records.map(a => <div className="admin-row" key={String(a.id)}>
              <button type="button" onClick={() => setAchievement(a)}>{String(a.title_mn)}</button>
              <button type="button" className="admin-danger" onClick={() => remove("achievements", String(a.id))}>Устгах</button>
            </div>)}
          </section>
        )) : <p>Энэ жилд амжилт бүртгээгүй байна.</p>}
      </div></div></div>
  </section>;
}

function CoursesManager({ data, save, remove }: { data: AdminData; save: (r: string, v: Record<string, unknown>) => Promise<void>; remove: (r: string, id: string) => Promise<void> }) {
  const [sectionId, setSectionId] = useState(data.sections[0]?.id || "");
  const [form, setForm] = useState<Record<string, unknown>>({ section_id: sectionId, title_mn: "", short_desc_mn: "", full_desc_mn: "", teacher_name: "", schedule_mn: "", location_mn: "", max_students: null, tags: "" });
  const items = data.courseItems.filter(item => item.section_id === sectionId);
  return <section><AdminTitle title="Сургалт" action={<button className="admin-primary" onClick={() => setForm({ section_id: sectionId, title_mn: "" })}>Нэмэх</button>} />
    <SectionsManager data={data} save={save} />
    <div className="admin-tabs mb-4 flex flex-wrap gap-[.4rem]">{data.sections.map(s => <button key={s.id} className={sectionId === s.id ? "active" : ""} onClick={() => { setSectionId(s.id); setForm({ section_id: s.id, title_mn: "" }); }}>{s.title_mn}</button>)}</div>
    <div className="admin-split"><div className="admin-list">
      {items.map(item => <div className="admin-row" key={item.id}>
        <button type="button" onClick={() => setForm(item as unknown as Record<string, unknown>)}>{item.title_mn}</button>
        <button type="button" className="admin-danger" onClick={() => remove("courseItems", item.id)}>Устгах</button>
      </div>)}
      {!items.length && <p>Энэ ангилалд сургалт бүртгээгүй байна.</p>}
    </div>
    <form className="admin-form" onSubmit={async e => { e.preventDefault(); await save("courseItems", { ...form, section_id: sectionId, tags: String(form.tags || "").split(",").map(t => t.trim()).filter(Boolean) }); }}>
      {Object.entries({ title_mn: "Гарчиг", short_desc_mn: "Товч тайлбар", full_desc_mn: "Дэлгэрэнгүй тайлбар", teacher_name: "Багш", schedule_mn: "Хуваарь", location_mn: "Байршил" }).map(([key, label]) => <Field key={key} label={label}><textarea value={String(form[key] || "")} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} /></Field>)}
      <Field label="Сурагчдын дээд тоо"><input type="number" value={Number(form.max_students || 0)} onChange={e => setForm(f => ({ ...f, max_students: Number(e.target.value) }))} /></Field>
      <label><input type="checkbox" checked={form.is_active !== false} onChange={event => setForm(value => ({ ...value, is_active: event.target.checked }))} /> Идэвхтэй</label>
      <Field label="Эрэмбэ"><input type="number" min="0" value={Number(form.display_order || 0)} onChange={event => setForm(value => ({ ...value, display_order: Number(event.target.value) }))} /></Field>
      <Field label="Шошго"><input value={Array.isArray(form.tags) ? form.tags.join(", ") : String(form.tags || "")} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} /></Field>
      <button className="admin-primary">Хадгалах</button>
    </form></div>
  </section>;
}

const statusLabels = {
  accepted: "Тэнцсэн", pending: "Хүлээгдэж буй", waitlisted: "Хүлээлгийн жагсаалт",
  rejected: "Тэнцээгүй", incomplete: "Материал дутуу",
} as const;

function ApplicationsManager({ data, save, remove, reload, notify, request }: { data: AdminData; save: (r: string, v: Record<string, unknown>) => Promise<void>; remove: (r: string, id: string) => Promise<void>; reload: () => Promise<void>; notify: (toast: Toast) => void; request: AdminRequest }) {
  const [form, setForm] = useState<Record<string, unknown>>({ code: "", student_name: "", status: "pending", message_mn: "", academic_year: "2024-2025", grade_applying: "" });
  const [year, setYear] = useState("");
  const [status, setStatus] = useState("");
  const [csvRows, setCsvRows] = useState<Record<string, unknown>[]>([]);
  const rows = data.applications.filter(a => (!year || a.academic_year === year) && (!status || a.status === status));
  const years = [...new Set(data.applications.map(a => a.academic_year))];
  const exportRows = () => {
    const blob = new Blob([toCsv(rows as unknown as Record<string, unknown>[])], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "application-codes.csv"; a.click();
    URL.revokeObjectURL(url);
  };
  return <section><AdminTitle title="Элсэлтийн код" action={<div><button onClick={exportRows}>CSV татах</button><button className="admin-primary" onClick={() => setForm({ code: "", status: "pending", academic_year: "2024-2025" })}>Код нэмэх</button></div>} />
    <div className="admin-filters mb-[.8rem] flex gap-[.7rem]"><select aria-label="Хичээлийн жил" value={year} onChange={e => setYear(e.target.value)}><option value="">Бүх жил</option>{years.map(y => <option key={y} value={y}>{y}</option>)}</select><select aria-label="Төлөв" value={status} onChange={e => setStatus(e.target.value)}><option value="">Бүх төлөв</option>{Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></div>
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Код</th><th>Сурагч</th><th>Төлөв</th><th>Он</th><th scope="col"><span className="sr-only">Үйлдэл</span></th></tr></thead><tbody>{rows.map(row => <tr key={row.id}><td>{row.code}</td><td>{row.student_name}</td><td>{statusLabels[row.status]}</td><td>{row.academic_year}</td><td><button onClick={() => setForm(row as unknown as Record<string, unknown>)}>Засах</button><button className="admin-danger" onClick={() => remove("applications", row.id)}>Устгах</button></td></tr>)}</tbody></table></div>
    <div className="admin-split"><form className="admin-form" onSubmit={async e => { e.preventDefault(); await save("applications", { ...form, code: String(form.code || "").toUpperCase() }); }}>
      <Field label="Код"><input maxLength={8} value={String(form.code || "")} onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} /></Field>
      <Field label="Сурагчийн нэр"><input value={String(form.student_name || "")} onChange={e => setForm(f => ({ ...f, student_name: e.target.value }))} /></Field>
      <Field label="Төлөв"><select value={String(form.status || "pending")} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>{Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></Field>
      <Field label="Мэдэгдэл"><textarea value={String(form.message_mn || "")} onChange={e => setForm(f => ({ ...f, message_mn: e.target.value }))} /></Field>
      <Field label="Хичээлийн жил"><input value={String(form.academic_year || "")} onChange={e => setForm(f => ({ ...f, academic_year: e.target.value }))} /></Field>
      <Field label="Элсэх анги"><input type="number" value={Number(form.grade_applying || 0)} onChange={e => setForm(f => ({ ...f, grade_applying: Number(e.target.value) }))} /></Field>
      <button className="admin-primary">Код хадгалах</button>
    </form><div className="admin-form"><h2>Олноор оруулах</h2>
      <Field label="CSV мөрүүд"><textarea placeholder="code,student_name,status,message_mn,academic_year" onChange={e => setCsvRows(parseCsv(e.target.value))} /></Field>
      <Field label="CSV файл"><input type="file" accept=".csv" onChange={async e => {
        const file = e.target.files?.[0];
        if (file) setCsvRows(parseCsv(await file.text()));
      }} /></Field>
      <small role="status">{csvRows.length} мөр бэлэн</small>
      <button className="admin-primary" disabled={!csvRows.length} onClick={async () => { await request("/api/admin/bulk-applications", { method: "POST", body: JSON.stringify({ rows: csvRows }) }); notify({ kind: "success", text: "Орууллаа" }); await reload(); }}>Оруулах</button></div></div>
  </section>;
}

function SettingsManager({ data, save, notify, request }: { data: AdminData; save: (r: string, v: Record<string, unknown>) => Promise<void>; notify: (toast: Toast) => void; request: AdminRequest }) {
  const [form, setForm] = useState<Record<string, unknown>>(data.settings as unknown as Record<string, unknown> || {});
  const fields = [
    ["school_name_mn", "Сургуулийн нэр (Монгол)"],
    ["school_name_en", "Сургуулийн нэр (Англи)"],
    ["established", "Байгуулагдсан он"],
    ["student_count", "Сурагчдын тоо"],
    ["teacher_count", "Багш, ажилтны тоо"],
    ["club_count", "Клуб, дугуйлангийн тоо"],
    ["address_mn", "Хаяг"],
    ["city", "Хот"],
    ["phone", "Утас"],
    ["email", "И-мэйл"],
    ["facebook_url", "Facebook холбоос"],
    ["instagram_url", "Instagram холбоос"],
    ["youtube_url", "YouTube холбоос"],
    ["twitter_url", "X / Twitter холбоос"],
  ] as const;
  const numericFields = new Set(["established", "student_count", "teacher_count", "club_count"]);
  return <section><AdminTitle title="Сургуулийн тохиргоо" action={null} /><form className="admin-form wide" onSubmit={async e => { e.preventDefault(); await save("settings", form); }}>
    {fields.map(([key, label]) => <Field key={key} label={label}><input type={numericFields.has(key) ? "number" : "text"} value={String(form[key] || "")} onChange={e => setForm(f => ({ ...f, [key]: numericFields.has(key) ? Number(e.target.value) : e.target.value }))} /></Field>)}
    <UploadField label="Нүүр хуудасны зураг" bucket="site-assets" prefix="hero" value={String(form.hero_image_url || "")} onChange={url => setForm(f => ({ ...f, hero_image_url: url }))} notify={notify} request={request} />
    <UploadField label="Элсэлтийн гарын авлага (PDF)" bucket="documents" prefix="documents" value={String(form.application_guide_url || "")} linkLabel="Одоогийн гарын авлага (PDF)" onChange={url => setForm(f => ({ ...f, application_guide_url: url }))} notify={notify} request={request} />
    <h2>Хуудасны бичвэр</h2>
    {(Object.keys(defaultSiteCopy) as Array<keyof SiteCopy>).map(key => <Field key={key} label={siteCopyLabels[key]}><textarea value={String((form.site_copy as Partial<SiteCopy> | undefined)?.[key] ?? defaultSiteCopy[key])} onChange={event => setForm(previous => ({ ...previous, site_copy: { ...defaultSiteCopy, ...previous.site_copy as object, [key]: event.target.value } }))} /></Field>)}
    <button className="admin-primary">Хадгалах</button>
  </form></section>;
}

function HallManager({ data, save, remove, notify, request }: { data: AdminData; save: (resource: string, value: Record<string, unknown>) => Promise<void>; remove: (resource: string, id: string) => Promise<void>; notify: (toast: Toast) => void; request: AdminRequest }) {
  const blank = (): Omit<HallRecord, "id"> & { id?: string } => ({ name: "", scope: "international", photo: null, medals: [{ competition: "", medal: "Алт", year: "" }], is_published: false, is_featured: false, display_order: data.hallOfFame.length, source_url: null });
  const [form, setForm] = useState(blank);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return <section><AdminTitle title="Хүндэт самбар" action={<button className="admin-primary" type="button" onClick={() => { setForm(blank()); setError(""); }}>Сурагч нэмэх</button>} />
    <div className="admin-split"><div><Field label="Нэрээр хайх"><input value={query} onChange={event => setQuery(event.target.value)} /></Field><div className="admin-list cms-record-list">{data.hallOfFame.filter(item => item.name.toLowerCase().includes(query.toLowerCase())).map(item => <button key={item.id} onClick={() => { setForm(structuredClone(item)); setError(""); }} className={form.id === item.id ? "active" : ""}>{item.name}<small>{item.scope === "international" ? "Олон улс" : "Улс"} · {item.is_published ? "Нийтэлсэн" : "Ноорог"}</small></button>)}</div></div>
    <form className="admin-form" onSubmit={async event => { event.preventDefault(); setBusy(true); setError(""); try { await save("hallOfFame", form as unknown as Record<string, unknown>); setForm(blank()); } catch (error) { setError(error instanceof Error ? error.message : "Хадгалж чадсангүй"); } finally { setBusy(false); } }}>
      <Field label="Сурагчийн нэр"><input required maxLength={160} value={form.name} onChange={event => setForm(value => ({ ...value, name: event.target.value }))} /></Field>
      <Field label="Олимпиадын түвшин"><select value={form.scope} onChange={event => setForm(value => ({ ...value, scope: event.target.value as HallRecord["scope"] }))}><option value="international">Олон улс</option><option value="national">Улс</option></select></Field>
      <UploadField label="Сурагчийн зураг" bucket="achievement-images" prefix="achievements" imageKind="portrait" value={form.photo} onChange={photo => setForm(value => ({ ...value, photo }))} notify={notify} request={request} />
      <h3>Медаль, амжилтууд</h3>{form.medals.map((medal, index) => <fieldset className="cms-medal-fields" key={index}><legend>Амжилт {index + 1}</legend>{(["competition", "medal", "year"] as const).map(key => <Field key={key} label={key === "competition" ? "Олимпиад" : key === "medal" ? "Медаль" : "Он"}><input required={key !== "year"} value={medal[key]} onChange={event => setForm(value => ({ ...value, medals: value.medals.map((item, i) => i === index ? { ...item, [key]: event.target.value } : item) }))} /></Field>)}<button type="button" disabled={form.medals.length === 1} onClick={() => setForm(value => ({ ...value, medals: value.medals.filter((_, i) => i !== index) }))}>Медаль хасах</button></fieldset>)}
      <button type="button" onClick={() => setForm(value => ({ ...value, medals: [...value.medals, { competition: "", medal: "", year: "" }] }))}>Медаль нэмэх</button>
      <Field label="Эх сурвалжийн холбоос"><input type="url" value={form.source_url || ""} onChange={event => setForm(value => ({ ...value, source_url: event.target.value }))} /></Field>
      <Field label="Эрэмбэ"><input type="number" min="0" max="10000" value={form.display_order} onChange={event => setForm(value => ({ ...value, display_order: Number(event.target.value) }))} /></Field>
      <label><input type="checkbox" checked={form.is_published} onChange={event => setForm(value => ({ ...value, is_published: event.target.checked }))} /> Нийтлэх</label>
      {error && <p role="alert">{error}</p>}<button className="admin-primary" disabled={busy}>{busy ? "Хадгалж байна…" : "Хадгалах"}</button>
      {form.id && <button type="button" className="admin-danger" onClick={async () => { await remove("hallOfFame", form.id!); setForm(blank()); }}>Сурагч устгах</button>}
    </form></div></section>;
}

function SectionsManager({ data, save }: { data: AdminData; save: (resource: string, value: Record<string, unknown>) => Promise<void> }) {
  const [form, setForm] = useState<Record<string, unknown>>({ title_mn: "", slug: "", description_mn: "", icon: "book", display_order: 0, is_active: true });
  return <details className="admin-panel"><summary>Сургалтын ангилал удирдах</summary><div className="admin-tabs mb-4 flex flex-wrap gap-[.4rem]">{data.sections.map(section => <button type="button" key={section.id} onClick={() => setForm(section as unknown as Record<string, unknown>)}>{section.title_mn}</button>)}<button type="button" onClick={() => setForm({ title_mn: "", slug: "", description_mn: "", icon: "book", display_order: data.sections.length, is_active: true })}>Ангилал нэмэх</button></div><form className="admin-form" onSubmit={async event => { event.preventDefault(); await save("sections", form); }}>{Object.entries({ title_mn: "Ангиллын нэр", slug: "Холбоосын нэр", description_mn: "Тайлбар", icon: "Дүрс" }).map(([key, label]) => <Field key={key} label={label}><input required={key === "title_mn" || key === "slug"} value={String(form[key] || "")} onChange={event => setForm(value => ({ ...value, [key]: event.target.value }))} /></Field>)}<Field label="Эрэмбэ"><input type="number" min="0" value={Number(form.display_order || 0)} onChange={event => setForm(value => ({ ...value, display_order: Number(event.target.value) }))} /></Field><label><input type="checkbox" checked={form.is_active !== false} onChange={event => setForm(value => ({ ...value, is_active: event.target.checked }))} /> Идэвхтэй</label><button className="admin-primary">Ангилал хадгалах</button></form></details>;
}
