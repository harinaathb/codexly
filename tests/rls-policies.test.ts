import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

function readMigration(name: string): string {
  return readFileSync(new URL(`../supabase/migrations/${name}`, import.meta.url), "utf8");
}

const subjectsSql = readMigration("20261212000001_create_subjects.sql");
const modulesSql = readMigration("20261212000002_create_modules.sql");
const itemsSql = readMigration("20261212000003_create_items_and_storage.sql");
const sharesSql = readMigration("20261213000006_add_subject_shares.sql");

const TABLES: { name: string; sql: string }[] = [
  { name: "subjects", sql: subjectsSql },
  { name: "modules", sql: modulesSql },
  { name: "items", sql: itemsSql },
];

describe("table security", () => {
  for (const table of TABLES) {
    it(`forces Row Level Security on ${table.name}`, () => {
      const flat = table.sql.replace(/\s+/g, " ");
      expect(flat).toContain(`alter table public.${table.name} enable row level security;`);
      expect(flat).toContain(`alter table public.${table.name} force row level security;`);
    });

    it(`gives anon no grants on ${table.name}`, () => {
      expect(table.sql.replace(/\s+/g, " ")).toContain(
        `revoke all on table public.${table.name} from anon;`,
      );
    });

    it(`scopes every ${table.name} policy to the row owner`, () => {
      const policies = (table.sql.match(/create policy[\s\S]*?;/g) ?? []).filter((policy) =>
        policy.includes(`on public.${table.name}`),
      );
      expect(policies.length).toBe(4);

      for (const policy of policies) {
        expect(policy).toContain("to authenticated");
        expect(policy).toMatch(/\(select auth\.uid\(\)\)\s*=\s*user_id/);
      }

      const permission = ["select", "insert", "update", "delete"];
      for (const word of permission) {
        expect(policies.some((policy) => policy.includes(`for ${word}`))).toBe(true);
      }
    });
  }
});

describe("subject shares", () => {
  it("forces Row Level Security and blocks anon", () => {
    const flat = sharesSql.replace(/\s+/g, " ");
    expect(flat).toContain("alter table public.subject_shares enable row level security;");
    expect(flat).toContain("alter table public.subject_shares force row level security;");
    expect(flat).toContain("revoke all on table public.subject_shares from anon;");
  });

  it("lets only the recipient answer a pending share", () => {
    const policies = sharesSql.match(/create policy[\s\S]*?;/g) ?? [];
    const updatePolicy = policies.find((policy) => policy.includes("for update"));

    expect(updatePolicy).toBeDefined();
    expect(updatePolicy).toContain("to authenticated");
    expect(updatePolicy).toContain("status = 'pending'");
    expect(updatePolicy).toContain("recipient_email = lower(coalesce((select auth.jwt() ->> 'email'), ''))");
  });

  it("lets only the sender create or delete a share", () => {
    const policies = sharesSql.match(/create policy[\s\S]*?;/g) ?? [];
    const insertPolicy = policies.find((policy) => policy.includes("for insert"));
    const deletePolicy = policies.find((policy) => policy.includes("for delete"));

    expect(insertPolicy).toContain("owner_id = (select auth.uid())");
    expect(deletePolicy).toContain("owner_id = (select auth.uid())");
  });
});

describe("cross-user references", () => {
  it("links a module to a subject owned by the same user", () => {
    const flat = modulesSql.replace(/\s+/g, " ");
    expect(flat).toContain("foreign key (subject_id, user_id)");
    expect(flat).toContain("references public.subjects (id, user_id)");
  });

  it("links an item to a module owned by the same user", () => {
    const flat = itemsSql.replace(/\s+/g, " ");
    expect(flat).toContain("foreign key (module_id, user_id)");
    expect(flat).toContain("references public.modules (id, user_id)");
  });
});

describe("storage bucket", () => {
  it("creates a private bucket", () => {
    const flat = itemsSql.replace(/\s+/g, " ");
    expect(flat).toContain("values ('vault', 'vault', false)");
  });

  it("scopes each storage policy to the first path folder", () => {
    const policies = itemsSql.match(/create policy[\s\S]*?;/g) ?? [];
    const storagePolicies = policies.filter((policy) => policy.includes("on storage.objects"));

    expect(storagePolicies.length).toBe(4);

    for (const policy of storagePolicies) {
      expect(policy).toMatch(
        /\(storage\.foldername\(name\)\)\[1\]\s*=\s*\(select auth\.uid\(\)\)::text/,
      );
    }
  });
});
