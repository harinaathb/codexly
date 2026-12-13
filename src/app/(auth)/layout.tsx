import { BrandLink } from "@/components/brand";

const SECTIONS = ["Books", "LLM Links", "Files", "Photos"];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-brand-ink p-12 text-brand-cream lg:flex">
        <div
          aria-hidden="true"
          className="absolute -right-20 top-28 size-72 rounded-full border border-brand-orange/40"
        />
        <div
          aria-hidden="true"
          className="absolute -right-6 top-44 size-40 rounded-full border border-brand-cream/10"
        />

        <BrandLink className="relative z-10 text-brand-cream" />

        <div className="relative z-10 max-w-md">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-orange">
            Private study vault
          </p>
          <h2 className="mt-5 text-4xl font-semibold leading-[1.1] tracking-tight">
            Everything you study. One private shelf.
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-6 text-brand-cream/70">
            Organize each subject into modules, then keep books, links, files, and photos together.
            Only you can open the shelf.
          </p>
        </div>

        <ul className="relative z-10 grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
          {SECTIONS.map((section, index) => (
            <li
              key={section}
              className="flex items-baseline gap-3 border-t border-brand-cream/15 pt-3"
            >
              <span className="font-mono text-xs text-brand-orange">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span>{section}</span>
            </li>
          ))}
        </ul>
      </aside>

      <main
        id="main-content"
        className="flex min-h-screen items-center justify-center px-5 py-12 sm:px-8"
      >
        {children}
      </main>
    </div>
  );
}
