import { expect, test } from "@playwright/test";

test("renders ISGP registration form and reveals sections after choosing a unit", async ({
  page,
}) => {
  await page.goto("/");

  await expect(page).toHaveTitle(/Registro Seminarios ISGP/);
  await expect(page.getByRole("heading", { name: "Registro de participantes" })).toBeVisible();
  await expect(page.getByText("Elige tu unidad para continuar con el registro.")).toBeVisible();

  await page.getByLabel(/Unidad a la que pertenece/).selectOption("Unidad Córdoba Sucre");

  await expect(page.getByRole("heading", { name: "Datos personales" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Enviar registro" })).toBeVisible();
});

test("renders ISGP admin portal initial page at /admin", async ({ page }) => {
  await page.goto("/admin");

  await expect(page).toHaveTitle(/Portal administrativo/);
  await expect(page.getByRole("heading", { name: "Panel administrativo" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Estado por unidad" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Unidad Córdoba Sucre" })).toBeVisible();
});
