import { act, fireEvent, render, screen } from "@testing-library/react";
import { useEffect, useState } from "react";
import { DisplayPlayer } from "../src/client/components/display-player";
import { createDefaultSettings } from "../src/shared/defaults";
import { DISPLAY_HEIGHT, DISPLAY_WIDTH } from "../src/shared/display/bitmap";
import { renderAppFrames } from "../src/shared/display/renderers";
import type { AppInstance } from "../src/shared/types";
import type { PreviewPayload } from "../src/shared/types";

function createBitmap(fill = 0) {
  return Array.from({ length: DISPLAY_HEIGHT }, () => Array(DISPLAY_WIDTH).fill(fill));
}

function createBitmapWithPixel(x: number, y: number) {
  const bitmap = createBitmap(0);
  bitmap[y][x] = 1;
  return bitmap;
}

describe("DisplayPlayer", () => {
  it("cycles through preview frames using their durations", () => {
    vi.useFakeTimers();

    const preview: PreviewPayload = {
      generatedAt: new Date().toISOString(),
      settings: {
        display: {
          timezone: "UTC",
          locale: "en-GB",
          use24Hour: true,
          pixelSize: 12,
          brightness: 1,
          scrollSpeed: 12.6,
          offPixelVisibility: 0.62
        },
        weather: {
          locationName: "London",
          latitude: 51.5,
          longitude: -0.1,
          units: "celsius"
        },
        previewPollMs: 15000
      },
      apps: [
        {
          appId: "clock",
          name: "Clock",
          kind: "clock",
          durationMs: 400,
          status: {
            status: "healthy",
            hiddenFromRotation: false
          },
          frames: [
            {
              id: "frame-1",
              durationMs: 400,
              transition: "slide",
              bitmap: createBitmap(1)
            }
          ]
        },
        {
          appId: "weather",
          name: "Weather",
          kind: "weather",
          durationMs: 400,
          status: {
            status: "healthy",
            hiddenFromRotation: false
          },
          frames: [
            {
              id: "frame-2",
              durationMs: 400,
              transition: "slide",
              bitmap: createBitmap(0)
            }
          ]
        }
      ]
    };

    render(<DisplayPlayer preview={preview} />);
    expect(screen.getAllByText("Clock").length).toBeGreaterThan(0);

    act(() => {
      vi.advanceTimersByTime(450);
    });

    expect(screen.getAllByText("Weather").length).toBeGreaterThan(0);
    vi.useRealTimers();
  });

  it("advances to the next tile on tap instead of the next frame", () => {
    const preview: PreviewPayload = {
      generatedAt: new Date().toISOString(),
      settings: {
        display: {
          timezone: "UTC",
          locale: "en-GB",
          use24Hour: true,
          pixelSize: 12,
          brightness: 1,
          scrollSpeed: 12.6,
          offPixelVisibility: 0.62
        },
        weather: {
          locationName: "London",
          latitude: 51.5,
          longitude: -0.1,
          units: "celsius"
        },
        previewPollMs: 15000
      },
      apps: [
        {
          appId: "clock",
          name: "Clock",
          kind: "clock",
          durationMs: 400,
          status: {
            status: "healthy",
            hiddenFromRotation: false
          },
          frames: [
            {
              id: "clock-frame-1",
              durationMs: 400,
              transition: "slide",
              bitmap: createBitmap(1)
            },
            {
              id: "clock-frame-2",
              durationMs: 400,
              transition: "slide",
              bitmap: createBitmap(1)
            }
          ]
        },
        {
          appId: "weather",
          name: "Weather",
          kind: "weather",
          durationMs: 400,
          status: {
            status: "healthy",
            hiddenFromRotation: false
          },
          frames: [
            {
              id: "weather-frame-1",
              durationMs: 400,
              transition: "slide",
              bitmap: createBitmap(0)
            }
          ]
        }
      ]
    };

    render(<DisplayPlayer preview={preview} advanceOnTap />);
    fireEvent.click(screen.getByRole("button", { name: "Advance to next tile" }));

    expect(screen.getAllByText("Weather").length).toBeGreaterThan(0);
  });

  it("keeps the current tile active when auto switching is disabled", () => {
    vi.useFakeTimers();

    const preview: PreviewPayload = {
      generatedAt: new Date().toISOString(),
      settings: {
        display: {
          timezone: "UTC",
          locale: "en-GB",
          use24Hour: true,
          pixelSize: 12,
          brightness: 1,
          scrollSpeed: 12.6,
          offPixelVisibility: 0.62
        },
        weather: {
          locationName: "London",
          latitude: 51.5,
          longitude: -0.1,
          units: "celsius"
        },
        previewPollMs: 15000
      },
      apps: [
        {
          appId: "clock",
          name: "Clock",
          kind: "clock",
          durationMs: 250,
          status: {
            status: "healthy",
            hiddenFromRotation: false
          },
          frames: [
            {
              id: "clock-frame-1",
              durationMs: 250,
              transition: "slide",
              bitmap: createBitmap(1)
            }
          ]
        },
        {
          appId: "weather",
          name: "Weather",
          kind: "weather",
          durationMs: 250,
          status: {
            status: "healthy",
            hiddenFromRotation: false
          },
          frames: [
            {
              id: "weather-frame-1",
              durationMs: 250,
              transition: "slide",
              bitmap: createBitmap(0)
            }
          ]
        }
      ]
    };

    render(<DisplayPlayer preview={preview} advanceOnTap autoSwitchTiles={false} />);

    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(screen.getAllByText("Clock").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: "Advance to next tile" }));

    expect(screen.getAllByText("Weather").length).toBeGreaterThan(0);
    vi.useRealTimers();
  });

  it("advances within a single tile when multiple frames are present", () => {
    vi.useFakeTimers();

    const preview: PreviewPayload = {
      generatedAt: new Date().toISOString(),
      settings: {
        display: {
          timezone: "UTC",
          locale: "en-GB",
          use24Hour: true,
          pixelSize: 12,
          brightness: 1,
          scrollSpeed: 12.6,
          offPixelVisibility: 0.62
        },
        weather: {
          locationName: "London",
          latitude: 51.5,
          longitude: -0.1,
          units: "celsius"
        },
        previewPollMs: 15000
      },
      apps: [
        {
          appId: "calendar",
          name: "Calendar",
          kind: "calendar",
          durationMs: 100,
          status: {
            status: "healthy",
            hiddenFromRotation: false
          },
          frames: [
            {
              id: "calendar-frame-1",
              durationMs: 100,
              transition: "slide",
              bitmap: createBitmapWithPixel(0, 0)
            },
            {
              id: "calendar-frame-2",
              durationMs: 100,
              transition: "slide",
              bitmap: createBitmapWithPixel(1, 0)
            }
          ]
        }
      ]
    };

    const { container } = render(<DisplayPlayer preview={preview} />);
    const activeIndexBefore = Array.from(container.querySelectorAll(".pixel")).findIndex(
      (pixel) => pixel.classList.contains("active")
    );
    expect(activeIndexBefore).toBe(0);

    act(() => {
      vi.advanceTimersByTime(120);
    });

    const activeIndexAfter = Array.from(container.querySelectorAll(".pixel")).findIndex(
      (pixel) => pixel.classList.contains("active")
    );
    expect(activeIndexAfter).toBe(1);
    vi.useRealTimers();
  });

  it("animates calendar marquee frames during playback", () => {
    vi.useFakeTimers();

    const settings = createDefaultSettings();
    settings.display.locale = "en-GB";
    settings.display.timezone = "UTC";
    settings.display.use24Hour = true;

    const calendarApp: AppInstance = {
      id: "calendar",
      kind: "calendar",
      name: "Calendar",
      enabled: true,
      order: 0,
      durationMs: 7000,
      config: {
        sourceType: "url",
        source: "https://example.com/private.ics",
        refreshIntervalMs: 900000,
        ttlMs: 1800000
      },
      state: {
        kind: "calendar",
        sourceLabel: "Private ICS",
        title: "NEXT MANAGER CATCHUP",
        startAt: "2026-03-08T15:30:00.000Z",
        isAllDay: false,
        fetchedAt: new Date().toISOString()
      },
      runtime: {
        status: "healthy",
        hiddenFromRotation: false
      }
    };

    const preview: PreviewPayload = {
      generatedAt: new Date().toISOString(),
      settings,
      apps: [
        {
          appId: calendarApp.id,
          name: calendarApp.name,
          kind: calendarApp.kind,
          durationMs: calendarApp.durationMs,
          status: calendarApp.runtime,
          frames: renderAppFrames(calendarApp, settings, new Date("2026-03-08T14:24:00Z"))
        }
      ]
    };

    const { container } = render(<DisplayPlayer preview={preview} />);
    const snapshotBefore = Array.from(container.querySelectorAll(".pixel"))
      .map((pixel) => (pixel.classList.contains("active") ? "1" : "0"))
      .join("");

    act(() => {
      vi.advanceTimersByTime(400);
    });

    const snapshotAfter = Array.from(container.querySelectorAll(".pixel"))
      .map((pixel) => (pixel.classList.contains("active") ? "1" : "0"))
      .join("");

    expect(snapshotAfter).not.toBe(snapshotBefore);
    vi.useRealTimers();
  });

  it("keeps animating when a fresh preview payload arrives", () => {
    vi.useFakeTimers();

    const settings = createDefaultSettings();
    settings.display.locale = "en-GB";
    settings.display.timezone = "UTC";
    settings.display.use24Hour = true;

    const calendarApp: AppInstance = {
      id: "calendar",
      kind: "calendar",
      name: "Calendar",
      enabled: true,
      order: 0,
      durationMs: 7000,
      config: {
        sourceType: "url",
        source: "https://example.com/private.ics",
        refreshIntervalMs: 900000,
        ttlMs: 1800000
      },
      state: {
        kind: "calendar",
        sourceLabel: "Private ICS",
        title: "NEXT MANAGER CATCHUP",
        startAt: "2026-03-08T15:30:00.000Z",
        isAllDay: false,
        fetchedAt: new Date().toISOString()
      },
      runtime: {
        status: "healthy",
        hiddenFromRotation: false
      }
    };

    const initialPreview: PreviewPayload = {
      generatedAt: new Date().toISOString(),
      settings,
      apps: [
        {
          appId: calendarApp.id,
          name: calendarApp.name,
          kind: calendarApp.kind,
          durationMs: calendarApp.durationMs,
          status: calendarApp.runtime,
          frames: renderAppFrames(calendarApp, settings, new Date("2026-03-08T14:24:00Z"))
        }
      ]
    };

    const { container, rerender } = render(<DisplayPlayer preview={initialPreview} />);

    act(() => {
      vi.advanceTimersByTime(250);
    });

    const snapshotBeforeRefresh = Array.from(container.querySelectorAll(".pixel"))
      .map((pixel) => (pixel.classList.contains("active") ? "1" : "0"))
      .join("");

    const refreshedPreview: PreviewPayload = {
      ...initialPreview,
      generatedAt: new Date(Date.now() + 1000).toISOString(),
      apps: [
        {
          ...initialPreview.apps[0],
          frames: renderAppFrames(calendarApp, settings, new Date("2026-03-08T14:24:01Z"))
        }
      ]
    };

    rerender(<DisplayPlayer preview={refreshedPreview} />);

    act(() => {
      vi.advanceTimersByTime(250);
    });

    const snapshotAfterRefresh = Array.from(container.querySelectorAll(".pixel"))
      .map((pixel) => (pixel.classList.contains("active") ? "1" : "0"))
      .join("");

    expect(snapshotAfterRefresh).not.toBe(snapshotBeforeRefresh);
    vi.useRealTimers();
  });

  it("keeps animating across unrelated parent rerenders", () => {
    vi.useFakeTimers();

    const settings = createDefaultSettings();
    settings.display.locale = "en-GB";
    settings.display.timezone = "UTC";
    settings.display.use24Hour = true;

    const calendarApp: AppInstance = {
      id: "calendar",
      kind: "calendar",
      name: "Calendar",
      enabled: true,
      order: 0,
      durationMs: 7000,
      config: {
        sourceType: "url",
        source: "https://example.com/private.ics",
        refreshIntervalMs: 900000,
        ttlMs: 1800000
      },
      state: {
        kind: "calendar",
        sourceLabel: "Private ICS",
        title: "NEXT MANAGER CATCHUP",
        startAt: "2026-03-08T15:30:00.000Z",
        isAllDay: false,
        fetchedAt: new Date().toISOString()
      },
      runtime: {
        status: "healthy",
        hiddenFromRotation: false
      }
    };

    const preview: PreviewPayload = {
      generatedAt: new Date().toISOString(),
      settings,
      apps: [
        {
          appId: calendarApp.id,
          name: calendarApp.name,
          kind: calendarApp.kind,
          durationMs: calendarApp.durationMs,
          status: calendarApp.runtime,
          frames: renderAppFrames(calendarApp, settings, new Date("2026-03-08T14:24:00Z"))
        }
      ]
    };

    function RerenderHarness() {
      const [, setTick] = useState(0);

      useEffect(() => {
        const interval = window.setInterval(() => {
          setTick((value) => value + 1);
        }, 20);

        return () => window.clearInterval(interval);
      }, []);

      return <DisplayPlayer preview={preview} />;
    }

    const { container } = render(<RerenderHarness />);
    const snapshotBefore = Array.from(container.querySelectorAll(".pixel"))
      .map((pixel) => (pixel.classList.contains("active") ? "1" : "0"))
      .join("");

    act(() => {
      vi.advanceTimersByTime(400);
    });

    const snapshotAfter = Array.from(container.querySelectorAll(".pixel"))
      .map((pixel) => (pixel.classList.contains("active") ? "1" : "0"))
      .join("");

    expect(snapshotAfter).not.toBe(snapshotBefore);
    vi.useRealTimers();
  });
});
