import "@/styles/home.css";
import { AlumniReunion } from "@/components/site/alumni-reunion";
import { AnniversaryPlan } from "@/components/site/anniversary-plan";
import { AnniversaryMemories, AnniversaryPortraits } from "@/components/site/anniversary-stories";
import { HomeContent } from "@/components/site/home-content";
import { SitePage } from "@/components/site/site-page";

import { getSiteData } from "@/lib/site-data";

export default async function Page() {
  const { preview } = await getSiteData();
  return (
    <SitePage page="home">
      <HomeContent>
        <AnniversaryPortraits />
        <AnniversaryPlan />
        <AlumniReunion />
        {preview && <AnniversaryMemories />}
      </HomeContent>
    </SitePage>
  );
}
