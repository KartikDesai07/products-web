import type { ReactNode } from "react";

/**
 * The only building blocks blog posts may use — keeps every article
 * on the design system. All server-safe (no client JS in article bodies).
 */

export function Lede({ children }: { children: ReactNode }) {
  return (
    <p className="text-lg leading-relaxed text-cream/90 sm:text-xl">
      {children}
    </p>
  );
}

export function P({ children }: { children: ReactNode }) {
  return <p className="leading-relaxed text-muted">{children}</p>;
}

export function Strong({ children }: { children: ReactNode }) {
  return <strong className="font-semibold text-cream">{children}</strong>;
}

export function H2({ children }: { children: ReactNode }) {
  return (
    <h2 className="mt-12 border-l-2 border-amber pl-4 font-display text-2xl font-bold tracking-tight text-cream sm:text-3xl">
      {children}
    </h2>
  );
}

export function Bullets({ items }: { items: ReactNode[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((item, i) => (
        <li key={i} className="flex gap-3 leading-relaxed text-muted">
          <span aria-hidden className="mt-0.5 text-amber">
            ✓
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function Numbered({ items }: { items: ReactNode[] }) {
  return (
    <ol className="space-y-3">
      {items.map((item, i) => (
        <li key={i} className="flex gap-4 leading-relaxed text-muted">
          <span className="font-mono text-sm font-bold text-amber">
            {String(i + 1).padStart(2, "0")}
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ol>
  );
}

/** Receipt-paper aside — for tips, warnings, and honest fine print. */
export function Callout({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <aside className="paper tear-t tear-b px-6 py-7">
      <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-amber-deep">
        {label}
      </p>
      <div className="mt-2 text-[15px] leading-relaxed text-paper-ink/85">
        {children}
      </div>
    </aside>
  );
}

export function PullQuote({ children }: { children: ReactNode }) {
  return (
    <blockquote className="border-l-2 border-amber py-1 pl-6">
      <p className="font-display text-2xl font-bold leading-snug text-cream">
        {children}
      </p>
    </blockquote>
  );
}

export function Rule() {
  return <div className="receipt-rule opacity-50" aria-hidden />;
}

/** Vertical rhythm wrapper each post returns as its root. */
export function Article({ children }: { children: ReactNode }) {
  return <div className="space-y-6">{children}</div>;
}
