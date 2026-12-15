import Image from "next/image";
import { SiteLink } from "./site-link";
import localFont from "next/font/local";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { unoptimizedPublicImage } from "@/lib/image-policy";
import { AnniversaryMark, schoolBrandName } from "./school-brand";
import styles from "./home-hero.module.css";

// This font contains only the lettering in schoolBrandName.
const schoolTitle = localFont({
  src: "../../app/fonts/school-title.woff2",
  adjustFontFallback: "Times New Roman",
  weight: "700",
  display: "swap",
});

export function HomeHero({ photo }: { photo: string }) {
  return (
    <section className={styles.hero} aria-labelledby="home-title">
      <Image className={styles.photo} src={photo} alt="" fill sizes="100vw" quality={60} loading="eager" fetchPriority="high" unoptimized={unoptimizedPublicImage(photo)} />
      <div className={styles.frame} aria-hidden="true" />
      <div className={styles.content}>
        <AnniversaryMark large eager />
        <h1 id="home-title" className={schoolTitle.className}>{schoolBrandName}</h1>
        <div className={styles.actions}>
          <a href="#oin-ajil">80 жилийн ой <ArrowDown size={18} aria-hidden="true" /></a>
          <SiteLink href="/about">Бидний тухай <ArrowUpRight size={18} aria-hidden="true" /></SiteLink>
        </div>
      </div>
      <a href="#discover" className={styles.scroll} aria-label="Цааш нээх"><ArrowDown size={22} aria-hidden="true" /></a>
    </section>
  );
}
