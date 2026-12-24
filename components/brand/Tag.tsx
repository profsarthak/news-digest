import type { ReactNode } from "react";

// Square mono data-label chip. With `href` it opens that page in a new tab.
export function Tag({ href, children }: { href?: string; children: ReactNode }) {
  const look =
    "inline-flex min-h-8 items-center border-[1.5px] border-ink-900 px-[9px] font-mono text-[11px] uppercase leading-none tracking-[0.06em] text-ink-700";
  if (!href) return <span className={look}>{children}</span>;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`${look} transition-colors duration-[170ms] hover:bg-ink-900 hover:text-paper motion-reduce:transition-none`}
    >
      {children}
    </a>
  );
}
