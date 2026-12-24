"use client";

import { useSyncExternalStore } from "react";

const format = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  hour: "2-digit",
  minute: "2-digit",
});

function subscribe(onTick: () => void) {
  const id = setInterval(onTick, 1000);
  return () => clearInterval(id);
}

export function SysClock() {
  const time = useSyncExternalStore(subscribe, () => format.format(new Date()), () => "--:--");
  return (
    <span className="text-ink-600">
      SYS.TIME {time}{" "}&middot; IST
    </span>
  );
}
