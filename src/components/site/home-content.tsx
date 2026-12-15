"use client";
import { SiteLink } from "./site-link";
import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import anniversaryFacts from "@/lib/data/anniversary-facts.json";
import { defaultSiteCopy } from "@/lib/site-copy";
import { HomeHero } from "@/components/site/home-hero";
import { NewsBrowser } from "@/components/site/news-browser";
import { useSiteData } from "@/components/site/site-data-provider";
import { LandingTimeline } from "@/components/site/landing-timeline";
import { Podcasts } from "@/components/site/podcasts";

export function HomeContent({ children }: { children: ReactNode }) {
  const { settings, news } = useSiteData();
  const copy = { ...defaultSiteCopy, ...settings.site_copy };
  return <main id="main-content">
    <HomeHero photo={settings.hero_image_url || "/school-bg.jpg"} />
    <section className="school-introduction shell" id="discover">
      <div>
        <h2>{copy.intro_title}</h2>
        <p>{copy.intro_description}</p>
      </div>
      <div className="school-numbers">
        <p><strong>{settings.student_count.toLocaleString("mn-MN")}</strong><span>6–12-р ангийн сурагч</span></p>
        <p><strong>{settings.teacher_count}</strong><span>Багш</span></p>
        {anniversaryFacts.medals.map(({ label, total, gold, silver, bronze }) => (
          <p key={label}>
            <strong>{total}</strong>
            <span>{label}<br />{gold} алт · {silver} мөнгө · {bronze} хүрэл</span>
          </p>
        ))}
      </div>
    </section>
    {news.length > 0 && (
      <section className="home-news shell" id="news">
        <div className="section-heading">
          <h2>Сургуулийн мэдээ</h2>
          <SiteLink href="/news" className="text-action">Бүх мэдээ <ArrowUpRight /></SiteLink>
        </div>
        <NewsBrowser home />
      </section>
    )}
    <LandingTimeline />
    <Podcasts />
    {children}
    <section className="join-section shell"><SiteLink className="join-link" href="/apply"><h2>{copy.join_title}</h2><ArrowUpRight aria-hidden="true" /></SiteLink></section>
  </main>;
}
