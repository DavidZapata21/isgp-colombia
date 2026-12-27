import type { Metadata } from "next";
import { Suspense } from "react";
import { readFormConfig } from "@/lib/server-storage";
import { AdminShell } from "../_components/admin-shell";
import { FormBuilder } from "./_components/form-builder";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Constructor del formulario",
};

export default async function AdminConstructorPage() {
  const initialConfig = await readFormConfig();

  return (
    <AdminShell active="constructor" extraWrapClass="isgp-wrap-builder">
      <Suspense
        fallback={
          <div className="isgp-card">
            <h1 className="isgp-h1">Constructor del formulario</h1>
          </div>
        }
      >
        <FormBuilder initialConfig={initialConfig} />
      </Suspense>
    </AdminShell>
  );
}
