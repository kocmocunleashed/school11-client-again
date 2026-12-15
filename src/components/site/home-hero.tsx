import Image from "next/image";
import Link from "next/link";
import { PT_Serif } from "next/font/google";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { unoptimizedPublicImage } from "@/lib/image-policy";
import { AnniversaryMark, schoolBrandName } from "./school-brand";
import styles from "./home-hero.module.css";

const serif = PT_Serif({
  weight: "700",
  subsets: ["cyrillic", "cyrillic-ext"],
  display: "swap",
});

export function HomeHero({ photo }: { photo: string }) {
  return (
    <section className={styles.hero} aria-labelledby="home-title">
      <Image className={styles.photo} src={photo} alt="" fill sizes="100vw" loading="eager" unoptimized={unoptimizedPublicImage(photo)} />
      <div className={styles.frame} aria-hidden="true" />
      <div className={styles.content}>
        <AnniversaryMark large eager />
        <h1 id="home-title" className={serif.className}>{schoolBrandName}</h1>
        <div className={styles.actions}>
          <a href="#oin-ajil">80 жилийн ой <ArrowDown size={18} aria-hidden="true" /></a>
          <Link href="/about">Бидний тухай <ArrowUpRight size={18} aria-hidden="true" /></Link>
        </div>
      </div>
      <a href="#discover" className={styles.scroll} aria-label="Цааш нээх"><ArrowDown size={22} aria-hidden="true" /></a>
    </section>
  );
}
