import { notFound } from "next/navigation";
import { MockAdminApp } from "@/components/admin/mock-admin-app";
import { isAdminSection } from "@/components/admin/navigation";

export default async function MockAdminPage({ params }: { params: Promise<{ section?: string[] }> }) {
  const { section = [] } = await params;
  const [page] = section;
  if (section.length > 1 || (page !== undefined && !isAdminSection(page))) notFound();
  return <MockAdminApp page={page} />;
}
