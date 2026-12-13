import { describe, expect, it } from "vitest";

import {
  acceptSubjectShareSchema,
  createLinkSchema,
  createModuleSchema,
  createSubjectSchema,
  moduleFormSchema,
  renameSubjectSchema,
  sendSubjectFormSchema,
  sendSubjectSchema,
  subjectSharePayloadSchema,
  updateModuleSchema,
} from "@/lib/validation/study";

const MODULE_ID = "6f0c1e1c-6f0f-4f0f-8f0f-0f0f0f0f0f0f";

describe("subject schemas", () => {
  it("trims and accepts a subject name", () => {
    const parsed = createSubjectSchema.parse({ name: "  Mathematics  " });
    expect(parsed.name).toBe("Mathematics");
  });

  it("rejects an empty name and names over 120 characters", () => {
    expect(createSubjectSchema.safeParse({ name: "   " }).success).toBe(false);
    expect(createSubjectSchema.safeParse({ name: "a".repeat(121) }).success).toBe(false);
  });

  it("requires a uuid to rename a subject", () => {
    expect(renameSubjectSchema.safeParse({ id: "nope", name: "History" }).success).toBe(false);
  });
});

describe("module schemas", () => {
  it("turns the module number into a whole number", () => {
    const parsed = createModuleSchema.parse({
      subjectId: MODULE_ID,
      moduleNumber: "12",
      name: "Algebra",
    });
    expect(parsed.moduleNumber).toBe(12);
  });

  it("rejects zero, negatives, decimals, and text", () => {
    for (const value of ["0", "-1", "1.5", "abc", "1000"]) {
      expect(
        createModuleSchema.safeParse({ subjectId: MODULE_ID, moduleNumber: value, name: "Algebra" })
          .success,
      ).toBe(false);
    }
  });

  it("validates the module edit form", () => {
    expect(moduleFormSchema.safeParse({ moduleNumber: "4", name: "Vectors" }).success).toBe(true);
    expect(moduleFormSchema.safeParse({ moduleNumber: "", name: "Vectors" }).success).toBe(false);
    expect(
      updateModuleSchema.safeParse({ id: MODULE_ID, moduleNumber: "4", name: "Vectors" }).success,
    ).toBe(true);
  });
});

describe("subject share schemas", () => {
  it("accepts a subject id and a valid email", () => {
    const parsed = sendSubjectSchema.parse({ id: MODULE_ID, email: "  friend@example.com  " });
    expect(parsed.email).toBe("friend@example.com");
  });

  it("rejects a bad id or email", () => {
    expect(sendSubjectSchema.safeParse({ id: "nope", email: "friend@example.com" }).success).toBe(
      false,
    );
    expect(sendSubjectSchema.safeParse({ id: MODULE_ID, email: "not-an-email" }).success).toBe(
      false,
    );
    expect(sendSubjectFormSchema.safeParse({ email: "" }).success).toBe(false);
  });

  it("requires a uuid to accept or ignore a share", () => {
    expect(acceptSubjectShareSchema.safeParse({ id: MODULE_ID }).success).toBe(true);
    expect(acceptSubjectShareSchema.safeParse({ id: "share" }).success).toBe(false);
  });

  it("reads a version 1 share payload", () => {
    const payload = {
      version: 1,
      subjectName: "Biology",
      modules: [
        {
          number: 1,
          name: "Cell Division",
          items: [
            {
              kind: "link",
              title: "Mitosis thread",
              description: "A summary",
              url: "https://example.com/thread",
              mimeType: null,
              sizeBytes: null,
              extractedText: null,
              signedUrl: null,
              fileName: null,
            },
          ],
        },
      ],
    };

    expect(subjectSharePayloadSchema.safeParse(payload).success).toBe(true);
    expect(subjectSharePayloadSchema.safeParse({ ...payload, version: 2 }).success).toBe(false);
    expect(
      subjectSharePayloadSchema.safeParse({ ...payload, subjectName: "" }).success,
    ).toBe(false);
  });
});

describe("link schema", () => {
  it("accepts http and https links", () => {
    for (const url of ["https://example.com/a", "http://example.com"]) {
      expect(
        createLinkSchema.safeParse({ moduleId: MODULE_ID, title: "Thread", url, description: "" })
          .success,
      ).toBe(true);
    }
  });

  it("rejects other protocols and plain text", () => {
    for (const url of ["javascript:alert(1)", "ftp://example.com", "example.com", "  "]) {
      expect(
        createLinkSchema.safeParse({ moduleId: MODULE_ID, title: "Thread", url, description: "" })
          .success,
      ).toBe(false);
    }
  });

  it("limits the summary length", () => {
    expect(
      createLinkSchema.safeParse({
        moduleId: MODULE_ID,
        title: "Thread",
        url: "https://example.com",
        description: "a".repeat(2001),
      }).success,
    ).toBe(false);
  });
});
