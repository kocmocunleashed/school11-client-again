"use client";
import { useState } from "react";
import { Download, FileText } from "lucide-react";
import { PageIntro } from "@/components/site/page-intro";
import { useSiteData } from "@/components/site/site-data-provider";

export function ApplyContent() {
  const { settings, preview } = useSiteData();
  const [showGuide, setShowGuide] = useState(false);
  const guide = settings.application_guide_url || (preview ? "/application-guide.pdf" : null);

  return <main id="main-content" className="inner-page shell">
    <PageIntro title="Элсэлт" />
    <article className="guide-card">
      <div>
        <h2>Элсэлтийн гарын авлага</h2>
        <span>Шаардлагатай материал, хугацаа, бүртгэлийн дарааллыг PDF файлаас үзнэ үү.</span>
      </div>
      {guide ? <>
        <div className="guide-actions">
          <button type="button" className="secondary-button" aria-expanded={showGuide} onClick={() => setShowGuide(!showGuide)}>
            <FileText /> {showGuide ? "Хураах" : "PDF үзэх"}
          </button>
          <a className="text-action" href={guide} download><Download /> PDF татаж авах</a>
        </div>
        {showGuide && <object data={guide} type="application/pdf" aria-label="Элсэлтийн гарын авлага">
          <p>PDF харагдахгүй байна. Дээрх холбоосоор татаж авна уу.</p>
        </object>}
      </> : <p className="empty-state">Элсэлтийн гарын авлага хараахан нийтлэгдээгүй байна.</p>}
    </article>
  </main>;
}
