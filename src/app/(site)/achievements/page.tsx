import "@/styles/achievements.css";
import { SitePage } from "@/components/site/site-page";
import type { Metadata } from "next";
import { HallOfFame } from "@/components/site/hall-of-fame";
import { AchievementBrowser } from "@/components/site/achievement-browser";
import { PageIntro } from "@/components/site/page-intro";

export const metadata: Metadata = { title: "Амжилт", description: "Нийслэлийн 11-р сургуулийн олимпиад, судалгаа, сургалтын онцлох амжилтууд." };

export default async function AchievementsPage() {
  return <SitePage page="achievements"><main id="main-content" className="inner-page shell"><PageIntro title="Сургуулийн амжилт" description="Сурагч, багш, гэр бүлийн хамтын хичээл зүтгэлийг жил бүрийн баримт, амжилтаар нь харна уу." /><AchievementBrowser /><HallOfFame /></main></SitePage>;
}
