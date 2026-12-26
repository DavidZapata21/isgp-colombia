import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminPanel } from "./_components/admin-panel";
import { AdminShell } from "./_components/admin-shell";

export const metadata: Metadata = {
  title: "Portal administrativo",
};

export default function AdminPage() {
  return (
    <AdminShell active="panel">
      <Suspense
        fallback={
          <div className="isgp-card">
            <h1 className="isgp-h1">Panel administrativo</h1>
          </div>
        }
      >
        <AdminPanel />
      </Suspense>
    </AdminShell>
  );
}
