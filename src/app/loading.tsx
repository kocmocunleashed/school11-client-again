import { AnniversaryMark } from "@/components/site/school-brand";

export default function Loading() {
  return (
    <main className="state-page" aria-busy="true">
      <div className="state-card">
        <AnniversaryMark eager />
        <p role="status">Мэдээлэл ачаалж байна…</p>
      </div>
    </main>
  );
}
