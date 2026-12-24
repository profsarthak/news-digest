"use client";

import { useReadMarks } from "./readMarks";

export function ReadCount({ urls }: { urls: string[] }) {
  const marks = useReadMarks();
  const done = urls.filter((u) => marks.includes(u)).length;
  return (
    <span className="tabular-nums">
      {done}/{urls.length}
      <span className="sr-only"> read</span>
    </span>
  );
}
