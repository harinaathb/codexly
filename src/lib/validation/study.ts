import { z } from "zod";

import { emailSchema } from "@/lib/validation/auth";

export const uuidSchema = z.string().uuid("That record could not be found.");

export const subjectNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a subject name.")
  .max(120, "Use 120 characters or fewer.");

export const moduleNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a module name.")
  .max(120, "Use 120 characters or fewer.");

export const moduleNumberSchema = z
  .string()
  .trim()
  .min(1, "Enter a module number.")
  .regex(/^\d{1,3}$/, "Use a whole number between 1 and 999.")
  .transform((value) => Number(value))
  .refine((value) => value >= 1, "Use a whole number between 1 and 999.");

export const itemTitleSchema = z
  .string()
  .trim()
  .min(1, "Enter a title.")
  .max(200, "Use 200 characters or fewer.");

export const itemDescriptionSchema = z.string().trim().max(2000, "Use 2000 characters or fewer.");

export function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export const linkUrlSchema = z
  .string()
  .trim()
  .min(1, "Enter a link.")
  .max(2048, "Use 2048 characters or fewer.")
  .refine(isHttpUrl, "Enter a link that starts with http:// or https://.");

export const subjectFormSchema = z.object({
  name: subjectNameSchema,
});

export const moduleFormSchema = z.object({
  moduleNumber: z
    .string()
    .trim()
    .min(1, "Enter a module number.")
    .regex(/^\d{1,3}$/, "Use a whole number between 1 and 999.")
    .refine((value) => Number(value) >= 1, "Use a whole number between 1 and 999."),
  name: moduleNameSchema,
});

export const createSubjectSchema = z.object({
  name: subjectNameSchema,
});

export const renameSubjectSchema = z.object({
  id: uuidSchema,
  name: subjectNameSchema,
});

export const deleteSubjectSchema = z.object({
  id: uuidSchema,
});

export const createModuleSchema = z.object({
  subjectId: uuidSchema,
  moduleNumber: moduleNumberSchema,
  name: moduleNameSchema,
});

export const updateModuleSchema = z.object({
  id: uuidSchema,
  moduleNumber: moduleNumberSchema,
  name: moduleNameSchema,
});

export const deleteModuleSchema = z.object({
  id: uuidSchema,
});

export const createLinkSchema = z.object({
  moduleId: uuidSchema,
  title: itemTitleSchema,
  url: linkUrlSchema,
  description: itemDescriptionSchema,
});

export const deleteItemSchema = z.object({
  id: uuidSchema,
});

export const sendSubjectSchema = z.object({
  id: uuidSchema,
  email: emailSchema,
});

export const sendSubjectFormSchema = z.object({
  email: emailSchema,
});

export const acceptSubjectShareSchema = z.object({
  id: uuidSchema,
});

const shareItemSchema = z.object({
  kind: z.enum(["book", "link", "file", "photo"]),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(2000).nullable(),
  url: z.string().max(2048).nullable(),
  mimeType: z.string().max(255).nullable(),
  sizeBytes: z.number().int().positive().nullable(),
  extractedText: z.string().max(20000).nullable(),
  signedUrl: z.string().max(4096).nullable(),
  fileName: z.string().max(255).nullable(),
});

export const subjectSharePayloadSchema = z.object({
  version: z.literal(1),
  subjectName: subjectNameSchema,
  modules: z
    .array(
      z.object({
        number: z.number().int().min(1).max(999),
        name: moduleNameSchema,
        items: z.array(shareItemSchema).max(500),
      }),
    )
    .max(100),
});

export type SubjectSharePayload = z.infer<typeof subjectSharePayloadSchema>;

export type SubjectFormInput = z.infer<typeof subjectFormSchema>;
export type ModuleFormInput = z.infer<typeof moduleFormSchema>;
export type CreateLinkInput = z.infer<typeof createLinkSchema>;
export type SendSubjectFormInput = z.infer<typeof sendSubjectFormSchema>;

export const ITEM_KIND_LABELS = {
  book: "Book",
  link: "LLM Link",
  file: "File",
  photo: "Photo",
} as const;
