import { getPageData } from "@/lib/site-data";
import type { PublicPage } from "@/lib/public-page-data";
import { SiteDataProvider } from "./site-data-provider";

export async function SitePage({ page, children }: { page: PublicPage; children: React.ReactNode }) {
  return <SiteDataProvider initial={await getPageData(page)}>{children}</SiteDataProvider>;
}
