import type { ReactNode } from "react";
import { SysClock } from "./SysClock";

// The site's sticky mono bar: ◆ PROFSARTHAK on the left, live clock on the right.
export function StatusBar({ children }: { children?: ReactNode }) {
  return (
    <div className="sticky top-0 z-30 border-b-[1.5px] border-ink-900 bg-bone/90 backdrop-blur-sm">
      <div className="mx-auto flex h-11 max-w-2xl items-center justify-between px-4 font-mono text-[11px] tracking-[0.08em] text-ink-900">
        <span className="flex items-center gap-2">
          <span aria-hidden className="text-orange-500">&#9670;</span>
          <b>PROFSARTHAK</b>
          {children}
        </span>
        <SysClock />
      </div>
    </div>
  );
}
