import { SiteLink } from "@/components/site/site-link";

import { AnniversaryMark } from "@/components/site/school-brand";

export default function NotFound() {
  return (
    <main className="state-page">
      <div className="state-card">
        <AnniversaryMark eager />
        <strong>404</strong>
        <h1>Хуудас олдсонгүй</h1>
        <p>Хаяг өөрчлөгдсөн эсвэл устсан байна.</p>
        <SiteLink className="primary-button" href="/">Нүүр хуудас руу очих</SiteLink>
      </div>
    </main>
  );
}
