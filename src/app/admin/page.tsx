import type { Metadata } from "next";
import { Suspense } from "react";
import { readFormConfig, readRegistrations } from "@/lib/server-storage";
import { AdminPanel } from "./_components/admin-panel";
import { AdminShell } from "./_components/admin-shell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Portal administrativo",
};

export default async function AdminPage() {
  const [initialConfig, initialEntries] = await Promise.all([
    readFormConfig(),
    readRegistrations(),
  ]);

  return (
    <AdminShell active="panel">
      <Suspense
        fallback={
          <div className="isgp-card">
            <h1 className="isgp-h1">Panel administrativo</h1>
          </div>
        }
      >
        <AdminPanel initialConfig={initialConfig} initialEntries={initialEntries} />
      </Suspense>
    </AdminShell>
  );
}
