"use client";

import { AnniversaryMark } from "@/components/site/school-brand";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="state-page">
      <div className="state-card">
        <AnniversaryMark eager />
        <h1>Хуудсыг нээж чадсангүй</h1>
        <p>Сүлжээгээ шалгаад дахин оролдоно уу.</p>
        <button className="primary-button" type="button" onClick={reset}>Дахин оролдох</button>
      </div>
    </main>
  );
}
