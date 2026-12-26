import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell } from "../_components/admin-shell";
import { FormBuilder } from "./_components/form-builder";

export const metadata: Metadata = {
  title: "Constructor del formulario",
};

export default function AdminConstructorPage() {
  return (
    <AdminShell active="constructor" extraWrapClass="isgp-wrap-builder">
      <Suspense
        fallback={
          <div className="isgp-card">
            <h1 className="isgp-h1">Constructor del formulario</h1>
          </div>
        }
      >
        <FormBuilder />
      </Suspense>
    </AdminShell>
  );
}
