import { describe, expect, it, vi } from "vitest";
import { deleteApp, saveApp } from "../src/client/api";
import type { AppInstance } from "../src/shared/types";

describe("client api helpers", () => {
  it("does not send a JSON content type header for bodyless delete requests", async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    await deleteApp("app-123");

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = new Headers(init.headers);

    expect(init.method).toBe("DELETE");
    expect(headers.has("Content-Type")).toBe(false);
  });

  it("still sends JSON content type for requests with a body", async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            id: "clock",
            kind: "clock",
            name: "Main Clock",
            enabled: true,
            order: 0,
            durationMs: 5000,
            config: { face: "classic" },
            state: null,
            runtime: {
              status: "healthy",
              hiddenFromRotation: false
            }
          }),
          {
            status: 200,
            headers: {
              "Content-Type": "application/json"
            }
          }
        )
    );
    vi.stubGlobal("fetch", fetchMock);

    const app: AppInstance = {
      id: "clock",
      kind: "clock",
      name: "Main Clock",
      enabled: true,
      order: 0,
      durationMs: 5000,
      config: { face: "classic" },
      state: null,
      runtime: {
        status: "healthy",
        hiddenFromRotation: false
      }
    };

    await saveApp(app);

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = new Headers(init.headers);

    expect(init.method).toBe("PUT");
    expect(headers.get("Content-Type")).toBe("application/json");
  });
});
