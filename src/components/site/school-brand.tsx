import Image from "next/image";
import { SiteLink } from "./site-link";

export const schoolBrandName = "Нийслэлийн 11-р сургууль";

export function AnniversaryMark({ alt = "", eager = false, large = false }: { alt?: string; eager?: boolean; large?: boolean }) {
  return (
    <Image
      className="anniversary-mark"
      src="/school-anniversary-mark.webp"
      width={459}
      height={302}
      sizes={large ? "(max-width: 725px) 174px, (max-width: 1166px) 24vw, 280px" : "(max-width: 700px) 92px, (max-width: 1120px) 112px, 144px"}
      loading={eager ? "eager" : "lazy"}
      alt={alt}
    />
  );
}

export function SchoolBrand({ eager = false, onClick }: { eager?: boolean; onClick?: () => void }) {
  return (
    <SiteLink className="site-brand" href="/" onClick={onClick} aria-label={`${schoolBrandName} — Нүүр хуудас`}>
      <AnniversaryMark eager={eager} />
      <strong>{schoolBrandName}</strong>
    </SiteLink>
  );
}
