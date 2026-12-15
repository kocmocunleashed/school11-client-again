import { notFound } from "next/navigation";
import { AdminApp } from "@/components/admin/admin-app";
import { isAdminSection } from "@/components/admin/navigation";

export default async function AdminSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!isAdminSection(section)) notFound();
  return <AdminApp page={section} />;
}
