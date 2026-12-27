import { z } from "zod";

export const guestbookEntrySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "El nombre es obligatorio.")
    .max(50, "El nombre puede tener máximo 50 caracteres."),
  message: z
    .string()
    .trim()
    .min(1, "El mensaje es obligatorio.")
    .max(500, "El mensaje puede tener máximo 500 caracteres."),
});

export type GuestbookInput = z.infer<typeof guestbookEntrySchema>;
