type Props = { className?: string; angle?: number };

// The brand's stand-in for photography: hot orange with a halftone dot mask.
export function DitherBlock({ className = "", angle = 250 }: Props) {
  const fade = `linear-gradient(${angle}deg, #000, transparent 74%)`;
  return (
    <div aria-hidden className={`overflow-hidden bg-orange-500 ${className}`}>
      <div
        className="size-full opacity-90"
        style={{
          backgroundImage: "radial-gradient(var(--ink-900) 30%, transparent 31%)",
          backgroundSize: "12px 12px",
          maskImage: fade,
          WebkitMaskImage: fade,
        }}
      />
    </div>
  );
}
