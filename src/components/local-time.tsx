"use client";

import { useSyncExternalStore } from "react";

const subscribeToNothing = () => () => {};

/**
 * Shows a time ("14:05") in the viewer's own time zone. The server doesn't know that zone,
 * so the server render shows the time in UTC (marked) and the browser replaces it.
 */
export function LocalTime({ isoTimestamp }: { isoTimestamp: string }) {
  const date = new Date(isoTimestamp);
  const text = useSyncExternalStore(
    subscribeToNothing,
    () => date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
    () => `${date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" })} UTC`,
  );
  return <time dateTime={isoTimestamp}>{text}</time>;
}
