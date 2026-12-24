import Link from "next/link";
import type { ReactNode } from "react";

// The brand Button as a link: shifts into its shadow on hover, flat on press.
export function ButtonLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="flex min-h-12 items-center justify-center gap-2 border-[1.5px] border-ink-900 bg-paper px-5 font-mono text-[13px] uppercase leading-none tracking-[0.08em] text-ink-900 shadow-sm transition duration-[170ms] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-card active:translate-x-0 active:translate-y-0 active:shadow-xs motion-reduce:transition-none"
    >
      {children}
    </Link>
  );
}
