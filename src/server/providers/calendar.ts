import ical from "node-ical";
import type { CalendarState } from "../../shared/types.js";

interface CalendarConfig {
  sourceMode: "url" | "upload";
  icsUrl: string;
  uploadedFilePath: string;
  uploadedFileName: string;
}

interface CalendarEvent {
  type?: string;
  summary?: string;
  start?: Date;
  end?: Date;
  datetype?: string;
}

function isEvent(entry: unknown): entry is CalendarEvent {
  return entry !== null && typeof entry === "object" && "type" in entry;
}

export function pickUpcomingEvent(
  entries: CalendarEvent[],
  now: Date
): CalendarEvent | null {
  const upcoming = entries
    .filter(
      (entry) =>
        entry.type === "VEVENT" &&
        entry.start instanceof Date &&
        ((entry.end instanceof Date && entry.end >= now) || entry.start >= now)
    )
    .sort((left, right) => {
      const leftTime = left.start?.getTime() ?? 0;
      const rightTime = right.start?.getTime() ?? 0;
      return leftTime - rightTime;
    });

  return upcoming[0] ?? null;
}

export async function fetchCalendarState(
  config: CalendarConfig
): Promise<CalendarState> {
  const parsed = ((
    config.sourceMode === "upload"
      ? await ical.async.parseFile(config.uploadedFilePath)
      : await ical.async.fromURL(config.icsUrl)
  )) as Record<
    string,
    unknown
  >;
  const entries = Object.values(parsed).filter(isEvent);
  const upcoming = pickUpcomingEvent(entries, new Date());

  return {
    kind: "calendar",
    sourceLabel:
      config.sourceMode === "upload"
        ? config.uploadedFileName || "Uploaded ICS"
        : config.icsUrl,
    title: upcoming?.summary ?? null,
    startAt: upcoming?.start?.toISOString() ?? null,
    isAllDay: upcoming?.datetype === "date",
    fetchedAt: new Date().toISOString()
  };
}
