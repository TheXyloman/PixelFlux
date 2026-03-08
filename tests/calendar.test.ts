import ical from "node-ical";
import { fetchCalendarState, pickUpcomingEvent } from "../src/server/providers/calendar";

vi.mock("node-ical", () => ({
  default: {
    async: {
      fromURL: vi.fn(),
      parseFile: vi.fn()
    }
  }
}));

describe("calendar provider", () => {
  it("picks an ongoing event before later future events", () => {
    const now = new Date("2026-03-08T10:30:00Z");
    const event = pickUpcomingEvent(
      [
        {
          type: "VEVENT",
          summary: "Lunch",
          start: new Date("2026-03-08T12:00:00Z"),
          end: new Date("2026-03-08T13:00:00Z")
        },
        {
          type: "VEVENT",
          summary: "Standup",
          start: new Date("2026-03-08T10:00:00Z"),
          end: new Date("2026-03-08T11:00:00Z")
        }
      ],
      now
    );

    expect(event?.summary).toBe("Standup");
  });

  it("returns the next event from a mocked ICS feed", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-08T14:00:00Z"));
    vi.mocked(ical.async.fromURL).mockResolvedValue({
      first: {
        type: "VEVENT",
        summary: "All-day event",
        start: new Date("2026-03-09T00:00:00Z"),
        end: new Date("2026-03-10T00:00:00Z"),
        datetype: "date"
      },
      second: {
        type: "VEVENT",
        summary: "Timed event",
        start: new Date("2026-03-08T15:00:00Z"),
        end: new Date("2026-03-08T15:30:00Z")
      }
    });

    const state = await fetchCalendarState({
      sourceMode: "url",
      icsUrl: "https://example.com/calendar.ics",
      uploadedFilePath: "",
      uploadedFileName: ""
    });

    expect(state.title).toBe("Timed event");
    expect(state.isAllDay).toBe(false);
    expect(state.sourceLabel).toBe("https://example.com/calendar.ics");
    vi.useRealTimers();
  });

  it("reads an uploaded ICS file when calendar source mode is upload", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-08T14:00:00Z"));
    vi.mocked(ical.async.parseFile).mockResolvedValue({
      first: {
        type: "VEVENT",
        summary: "Private event",
        start: new Date("2099-03-08T16:00:00Z"),
        end: new Date("2099-03-08T17:00:00Z")
      }
    });

    const state = await fetchCalendarState({
      sourceMode: "upload",
      icsUrl: "",
      uploadedFilePath: "/tmp/private.ics",
      uploadedFileName: "private.ics"
    });

    expect(ical.async.parseFile).toHaveBeenCalledWith("/tmp/private.ics");
    expect(state.title).toBe("Private event");
    expect(state.sourceLabel).toBe("private.ics");
    vi.useRealTimers();
  });
});
