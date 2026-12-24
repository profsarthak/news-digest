import type { CSSProperties, ReactNode } from "react";

const CORNERS = [
  "left-[5px] top-[5px] border-l-[1.5px] border-t-[1.5px]",
  "right-[5px] top-[5px] border-r-[1.5px] border-t-[1.5px]",
  "bottom-[5px] left-[5px] border-b-[1.5px] border-l-[1.5px]",
  "bottom-[5px] right-[5px] border-b-[1.5px] border-r-[1.5px]",
];

// Small orange text needs to be a touch darker to stay readable on sage.
const ON_SAGE = { "--orange-700": "#a5350f" } as CSSProperties;

type Props = { surface?: "paper" | "sage"; children: ReactNode };

// Brand Card (square, ink border, hard shadow) with printer's crop marks.
export function CropFrame({ surface = "paper", children }: Props) {
  return (
    <div
      style={surface === "sage" ? ON_SAGE : undefined}
      className={`relative border-[1.5px] border-ink-900 shadow-card ${surface === "sage" ? "bg-sage" : "bg-paper"}`}
    >
      {CORNERS.map((c) => (
        <span key={c} aria-hidden className={`pointer-events-none absolute size-2.5 border-ink-900 ${c}`} />
      ))}
      {children}
    </div>
  );
}
