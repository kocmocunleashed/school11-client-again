"use client";

import { useState } from "react";
import { createMockAdminRequest } from "@/lib/admin/mock-database";
import { AdminApp } from "./admin-app";

import type { AdminPage } from "./navigation";

export function MockAdminApp({ page }: { page?: AdminPage }) {
  const [request] = useState(() => createMockAdminRequest());
  return <AdminApp page={page} mockRequest={request} />;
}
