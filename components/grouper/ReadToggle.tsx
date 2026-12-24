"use client";

import { setRead, useReadMarks } from "./readMarks";

export function ReadToggle({ url, title }: { url: string; title: string }) {
  const isRead = useReadMarks().includes(url);
  return (
    <label className="flex size-11 cursor-pointer items-center justify-center">
      <input
        type="checkbox"
        checked={isRead}
        onChange={(e) => setRead(url, e.target.checked)}
        aria-label={`Mark as read: ${title}`}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className="flex size-6 items-center justify-center border-[1.5px] border-ink-900 bg-paper font-mono text-sm leading-none text-transparent transition-colors duration-[170ms] peer-checked:bg-ink-900 peer-checked:text-paper peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-orange-500 motion-reduce:transition-none"
      >
        &#10003;
      </span>
    </label>
  );
}
