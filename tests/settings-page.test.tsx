import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { SettingsPage } from "../src/client/routes/settings-page";
import { DISPLAY_HEIGHT, DISPLAY_WIDTH } from "../src/shared/display/bitmap";
import type {
  AppDefinition,
  AppInstance,
  PixelFluxSettings,
  PreviewPayload
} from "../src/shared/types";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json"
    }
  });
}

describe("SettingsPage", () => {
  it("loads settings and saves edited global settings", async () => {
    const settings: PixelFluxSettings = {
      display: {
        timezone: "UTC",
        locale: "en-GB",
        use24Hour: false,
        pixelSize: 16,
        brightness: 0.9,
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
    };

    const apps: AppInstance[] = [
      {
        id: "clock",
        kind: "clock",
        name: "Main Clock",
        enabled: true,
        order: 0,
        durationMs: 5000,
        config: {
          face: "classic"
        },
        state: null,
        runtime: {
          status: "healthy",
          hiddenFromRotation: false
        }
      }
    ];

    const definitions: AppDefinition[] = [
      {
        id: "clock",
        kind: "clock",
        name: "Clock",
        description: "Clock",
        defaultConfig: {
          face: "classic"
        },
        defaultDurationMs: 5000,
        refreshPolicy: {
          kind: "manual"
        },
        configSchema: []
      }
    ];

    const preview: PreviewPayload = {
      generatedAt: new Date().toISOString(),
      settings,
      apps: [
        {
          appId: "clock",
          name: "Main Clock",
          kind: "clock",
          durationMs: 5000,
          status: {
            status: "healthy",
            hiddenFromRotation: false
          },
          frames: [
            {
              id: "clock-frame",
              durationMs: 5000,
              transition: "slide",
              bitmap: Array.from({ length: DISPLAY_HEIGHT }, () =>
                Array(DISPLAY_WIDTH).fill(1)
              )
            }
          ]
        }
      ]
    };

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input);
      if (path === "/api/settings" && (!init?.method || init.method === "GET")) {
        return jsonResponse(settings);
      }

      if (path === "/api/apps") {
        if (!init?.method || init.method === "GET") {
          return jsonResponse({
            apps,
            definitions
          });
        }

        return jsonResponse(apps[0]);
      }

      if (path === "/api/icons") {
        return jsonResponse({
          icons: [
            { id: "check", label: "Check" },
            { id: "alert", label: "Alert" }
          ]
        });
      }

      if (path === "/api/display/preview") {
        return jsonResponse(preview);
      }

      if (path === "/api/settings" && init?.method === "PUT") {
        const payload = JSON.parse(String(init.body));
        return jsonResponse(payload);
      }

      if (path.startsWith("/api/weather/locations")) {
        return jsonResponse([]);
      }

      return jsonResponse({}, 404);
    });

    vi.stubGlobal("fetch", fetchMock);

    render(<SettingsPage />);

    await screen.findByRole("heading", { name: "Global settings" });
    expect(screen.getAllByText("Main Clock").length).toBeGreaterThan(0);

    fireEvent.change(screen.getByDisplayValue("en-GB"), {
      target: { value: "en-US" }
    });
    fireEvent.change(screen.getByLabelText("Text scroll speed"), {
      target: { value: "9.5" }
    });
    fireEvent.change(screen.getByLabelText("Grid visibility"), {
      target: { value: "0.5" }
    });
    fireEvent.click(screen.getByRole("button", { name: "Save settings" }));

    await waitFor(() => {
      const putCall = fetchMock.mock.calls.find(
        ([path, init]) => path === "/api/settings" && init?.method === "PUT"
      );
      expect(putCall).toBeDefined();
      const payload = JSON.parse(String(putCall?.[1]?.body));
      expect(payload.display.locale).toBe("en-US");
      expect(payload.display.scrollSpeed).toBe(9.5);
      expect(payload.display.offPixelVisibility).toBe(0.5);
    });
  });

  it("deletes the selected tile", async () => {
    const settings: PixelFluxSettings = {
      display: {
        timezone: "UTC",
        locale: "en-GB",
        use24Hour: false,
        pixelSize: 16,
        brightness: 0.9,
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
    };

    const apps: AppInstance[] = [
      {
        id: "http-1",
        kind: "http_metric",
        name: "Requests",
        enabled: true,
        order: 0,
        durationMs: 5000,
        config: {
          url: "https://example.com",
          title: "Requests",
          jsonPath: "value",
          headersJson: "",
          token: "",
          tokenHeader: "Authorization",
          refreshIntervalMs: 60000,
          ttlMs: 120000
        },
        state: {
          kind: "http_metric",
          label: "Requests",
          value: "42",
          fetchedAt: new Date().toISOString()
        },
        runtime: {
          status: "healthy",
          hiddenFromRotation: false
        }
      }
    ];

    const definitions: AppDefinition[] = [
      {
        id: "http_metric",
        kind: "http_metric",
        name: "HTTP Metric",
        description: "HTTP",
        defaultConfig: {
          url: "",
          title: "Metric",
          jsonPath: "value",
          headersJson: "",
          token: "",
          tokenHeader: "Authorization",
          refreshIntervalMs: 60000,
          ttlMs: 120000
        },
        defaultDurationMs: 5000,
        refreshPolicy: {
          kind: "interval",
          defaultIntervalMs: 60000,
          staleAfterMs: 120000
        },
        configSchema: []
      }
    ];

    const previewBefore: PreviewPayload = {
      generatedAt: new Date().toISOString(),
      settings,
      apps: [
        {
          appId: "http-1",
          name: "Requests",
          kind: "http_metric",
          durationMs: 5000,
          status: {
            status: "healthy",
            hiddenFromRotation: false
          },
          frames: [
            {
              id: "http-frame",
              durationMs: 5000,
              transition: "slide",
              bitmap: Array.from({ length: DISPLAY_HEIGHT }, () =>
                Array(DISPLAY_WIDTH).fill(1)
              )
            }
          ]
        }
      ]
    };

    const previewAfter: PreviewPayload = {
      generatedAt: new Date().toISOString(),
      settings,
      apps: []
    };

    let deleted = false;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input);
      if (path === "/api/settings") {
        return jsonResponse(settings);
      }

      if (path === "/api/apps") {
        if (!init?.method || init.method === "GET") {
          return jsonResponse({
            apps: deleted ? [] : apps,
            definitions
          });
        }

        return jsonResponse(apps[0]);
      }

      if (path === "/api/icons") {
        return jsonResponse({
          icons: [
            { id: "check", label: "Check" },
            { id: "alert", label: "Alert" }
          ]
        });
      }

      if (path === "/api/display/preview") {
        return jsonResponse(deleted ? previewAfter : previewBefore);
      }

      if (path === "/api/apps/http-1" && init?.method === "DELETE") {
        deleted = true;
        return new Response(null, { status: 204 });
      }

      if (path.startsWith("/api/weather/locations")) {
        return jsonResponse([]);
      }

      return jsonResponse({}, 404);
    });

    vi.stubGlobal("fetch", fetchMock);

    render(<SettingsPage />);

    await screen.findByRole("button", { name: "Delete" });
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/apps/http-1",
        expect.objectContaining({
          method: "DELETE"
        })
      );
    });

    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
    });
  });

  it("preserves unsaved webhook edits while typing", async () => {
    const settings: PixelFluxSettings = {
      display: {
        timezone: "UTC",
        locale: "en-GB",
        use24Hour: false,
        pixelSize: 16,
        brightness: 0.9,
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
    };

    const apps: AppInstance[] = [
      {
        id: "webhook-1",
        kind: "webhook_metric",
        name: "n8n",
        enabled: true,
        order: 0,
        durationMs: 6000,
        config: {
          url: "",
          action: "status",
          headersJson: "",
          bodyJson: "",
          token: "",
          tokenHeader: "Authorization",
          refreshIntervalMs: 300000,
          ttlMs: 86400000
        },
        state: null,
        runtime: {
          status: "idle",
          hiddenFromRotation: true
        }
      }
    ];

    const definitions: AppDefinition[] = [
      {
        id: "webhook_metric",
        kind: "webhook_metric",
        name: "n8n Webhook",
        description: "Webhook",
        defaultConfig: {
          url: "",
          action: "status",
          headersJson: "",
          bodyJson: "",
          token: "",
          tokenHeader: "Authorization",
          refreshIntervalMs: 300000,
          ttlMs: 86400000
        },
        defaultDurationMs: 6000,
        refreshPolicy: {
          kind: "interval",
          defaultIntervalMs: 300000,
          staleAfterMs: 86400000
        },
        configSchema: [
          {
            key: "url",
            label: "Webhook URL",
            type: "text"
          },
          {
            key: "action",
            label: "Action header",
            type: "text"
          }
        ]
      }
    ];

    const preview: PreviewPayload = {
      generatedAt: new Date().toISOString(),
      settings,
      apps: []
    };

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input);
      if (path === "/api/settings" && (!init?.method || init.method === "GET")) {
        return jsonResponse(settings);
      }

      if (path === "/api/apps" && (!init?.method || init.method === "GET")) {
        return jsonResponse({
          apps,
          definitions
        });
      }

      if (path === "/api/icons") {
        return jsonResponse({
          icons: [{ id: "check", label: "Check" }]
        });
      }

      if (path === "/api/display/preview") {
        return jsonResponse(preview);
      }

      if (path.startsWith("/api/weather/locations")) {
        return jsonResponse([]);
      }

      return jsonResponse({}, 404);
    });

    vi.stubGlobal("fetch", fetchMock);

    render(<SettingsPage />);

    const urlInput = await screen.findByLabelText("Webhook URL");
    const enabledCheckbox = screen.getByLabelText("Enabled");

    fireEvent.change(urlInput, {
      target: { value: "https://n8n.example/webhook" }
    });
    fireEvent.click(enabledCheckbox);

    await waitFor(() => {
      expect(screen.getByLabelText("Webhook URL")).toHaveValue("https://n8n.example/webhook");
      expect(screen.getByLabelText("Enabled")).not.toBeChecked();
    });
  });

  it("tests webhook sources using the current editor config", async () => {
    const settings: PixelFluxSettings = {
      display: {
        timezone: "UTC",
        locale: "en-GB",
        use24Hour: false,
        pixelSize: 16,
        brightness: 0.9,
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
    };

    const apps: AppInstance[] = [
      {
        id: "webhook-1",
        kind: "webhook_metric",
        name: "n8n",
        enabled: true,
        order: 0,
        durationMs: 6000,
        config: {
          url: "",
          action: "status",
          headersJson: "",
          bodyJson: "",
          token: "",
          tokenHeader: "Authorization",
          refreshIntervalMs: 300000,
          ttlMs: 86400000
        },
        state: null,
        runtime: {
          status: "idle",
          hiddenFromRotation: true
        }
      }
    ];

    const definitions: AppDefinition[] = [
      {
        id: "webhook_metric",
        kind: "webhook_metric",
        name: "n8n Webhook",
        description: "Webhook",
        defaultConfig: {
          url: "",
          action: "status",
          headersJson: "",
          bodyJson: "",
          token: "",
          tokenHeader: "Authorization",
          refreshIntervalMs: 300000,
          ttlMs: 86400000
        },
        defaultDurationMs: 6000,
        refreshPolicy: {
          kind: "interval",
          defaultIntervalMs: 300000,
          staleAfterMs: 86400000
        },
        configSchema: [
          {
            key: "url",
            label: "Webhook URL",
            type: "text"
          },
          {
            key: "action",
            label: "Action header",
            type: "text"
          }
        ]
      }
    ];

    const preview: PreviewPayload = {
      generatedAt: new Date().toISOString(),
      settings,
      apps: []
    };

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input);
      if (path === "/api/settings" && (!init?.method || init.method === "GET")) {
        return jsonResponse(settings);
      }

      if (path === "/api/apps" && (!init?.method || init.method === "GET")) {
        return jsonResponse({
          apps,
          definitions
        });
      }

      if (path === "/api/icons") {
        return jsonResponse({
          icons: [{ id: "check", label: "Check" }]
        });
      }

      if (path === "/api/display/preview") {
        return jsonResponse(preview);
      }

      if (path === "/api/integrations/webhook/webhook-1/test" && init?.method === "POST") {
        return jsonResponse({
          icon: "check",
          data: "42",
          updatedAt: new Date().toISOString()
        });
      }

      if (path.startsWith("/api/weather/locations")) {
        return jsonResponse([]);
      }

      return jsonResponse({}, 404);
    });

    vi.stubGlobal("fetch", fetchMock);

    render(<SettingsPage />);

    fireEvent.change(await screen.findByLabelText("Webhook URL"), {
      target: { value: "https://n8n.example/webhook" }
    });
    fireEvent.change(screen.getByLabelText("Action header"), {
      target: { value: "calendar" }
    });
    fireEvent.click(screen.getByRole("button", { name: "Test webhook source" }));

    await waitFor(() => {
      const testCall = fetchMock.mock.calls.find(
        ([path, init]) =>
          path === "/api/integrations/webhook/webhook-1/test" && init?.method === "POST"
      );
      expect(testCall).toBeDefined();
      const payload = JSON.parse(String(testCall?.[1]?.body));
      expect(payload.config.url).toBe("https://n8n.example/webhook");
      expect(payload.config.action).toBe("calendar");
    });

    expect(
      await screen.findByText('Last test returned icon "check" with data "42".')
    ).toBeInTheDocument();
  });

  it("opens the webhook icon preview modal and switches icons", async () => {
    const settings: PixelFluxSettings = {
      display: {
        timezone: "UTC",
        locale: "en-GB",
        use24Hour: false,
        pixelSize: 16,
        brightness: 0.9,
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
    };

    const apps: AppInstance[] = [
      {
        id: "clock",
        kind: "clock",
        name: "Main Clock",
        enabled: true,
        order: 0,
        durationMs: 5000,
        config: {
          face: "classic"
        },
        state: null,
        runtime: {
          status: "healthy",
          hiddenFromRotation: false
        }
      }
    ];

    const definitions: AppDefinition[] = [
      {
        id: "clock",
        kind: "clock",
        name: "Clock",
        description: "Clock",
        defaultConfig: {
          face: "classic"
        },
        defaultDurationMs: 5000,
        refreshPolicy: {
          kind: "manual"
        },
        configSchema: []
      }
    ];

    const preview: PreviewPayload = {
      generatedAt: new Date().toISOString(),
      settings,
      apps: []
    };

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input);
      if (path === "/api/settings") {
        return jsonResponse(settings);
      }

      if (path === "/api/apps") {
        return jsonResponse({
          apps,
          definitions
        });
      }

      if (path === "/api/icons") {
        return jsonResponse({
          icons: [
            { id: "check", label: "Check" },
            { id: "alert", label: "Alert" }
          ]
        });
      }

      if (path === "/api/display/preview") {
        return jsonResponse(preview);
      }

      if (path.startsWith("/api/weather/locations")) {
        return jsonResponse([]);
      }

      return jsonResponse({}, 404);
    });

    vi.stubGlobal("fetch", fetchMock);

    render(<SettingsPage />);

    await screen.findByRole("button", { name: "Preview icons" });
    fireEvent.click(screen.getByRole("button", { name: "Preview icons" }));

    expect(await screen.findByRole("dialog", { name: "Icon preview" })).toBeInTheDocument();
    expect(screen.getByText("Webhook name: check")).toBeInTheDocument();

    fireEvent.change(screen.getByDisplayValue("Check"), {
      target: { value: "alert" }
    });

    await waitFor(() => {
      expect(screen.getByText("Webhook name: alert")).toBeInTheDocument();
    });
  });

  it("imports tile backups from the settings page", async () => {
    const settings: PixelFluxSettings = {
      display: {
        timezone: "UTC",
        locale: "en-GB",
        use24Hour: false,
        pixelSize: 16,
        brightness: 0.9,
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
    };

    const initialApps: AppInstance[] = [
      {
        id: "clock",
        kind: "clock",
        name: "Main Clock",
        enabled: true,
        order: 0,
        durationMs: 5000,
        config: {
          face: "classic"
        },
        state: null,
        runtime: {
          status: "healthy",
          hiddenFromRotation: false
        }
      }
    ];

    const importedApps: AppInstance[] = [
      ...initialApps,
      {
        id: "webhook-1",
        kind: "webhook_metric",
        name: "Imported Hook",
        enabled: true,
        order: 1,
        durationMs: 6000,
        config: {
          url: "https://example.com/hook",
          action: "status",
          headersJson: "",
          bodyJson: "",
          token: "",
          tokenHeader: "Authorization",
          refreshIntervalMs: 300000,
          ttlMs: 86400000
        },
        state: null,
        runtime: {
          status: "idle",
          hiddenFromRotation: true
        }
      }
    ];

    const definitions: AppDefinition[] = [
      {
        id: "clock",
        kind: "clock",
        name: "Clock",
        description: "Clock",
        defaultConfig: {
          face: "classic"
        },
        defaultDurationMs: 5000,
        refreshPolicy: {
          kind: "manual"
        },
        configSchema: []
      },
      {
        id: "webhook_metric",
        kind: "webhook_metric",
        name: "n8n Webhook",
        description: "Webhook",
        defaultConfig: {
          url: "",
          action: "status",
          headersJson: "",
          bodyJson: "",
          token: "",
          tokenHeader: "Authorization",
          refreshIntervalMs: 300000,
          ttlMs: 86400000
        },
        defaultDurationMs: 6000,
        refreshPolicy: {
          kind: "interval",
          defaultIntervalMs: 300000,
          staleAfterMs: 86400000
        },
        configSchema: []
      }
    ];

    const preview: PreviewPayload = {
      generatedAt: new Date().toISOString(),
      settings,
      apps: []
    };

    let imported = false;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input);
      if (path === "/api/settings") {
        return jsonResponse(settings);
      }

      if (path === "/api/apps" && (!init?.method || init.method === "GET")) {
        return jsonResponse({
          apps: imported ? importedApps : initialApps,
          definitions
        });
      }

      if (path === "/api/apps/import" && init?.method === "POST") {
        imported = true;
        return jsonResponse({
          importedCount: 1,
          apps: [importedApps[1]],
          warnings: []
        });
      }

      if (path === "/api/icons") {
        return jsonResponse({
          icons: [{ id: "check", label: "Check" }]
        });
      }

      if (path === "/api/display/preview") {
        return jsonResponse(preview);
      }

      if (path.startsWith("/api/weather/locations")) {
        return jsonResponse([]);
      }

      return jsonResponse({}, 404);
    });

    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<SettingsPage />);

    await screen.findByRole("button", { name: "Import tiles" });
    const fileInput = container.querySelector(
      'input[type="file"][accept="application/json,.json"]'
    ) as HTMLInputElement | null;
    expect(fileInput).not.toBeNull();

    const backupFile = new File(
      [
        JSON.stringify({
          version: 1,
          exportedAt: "2026-03-08T23:15:00.000Z",
          apps: [
            {
              kind: "webhook_metric",
              name: "Imported Hook",
              enabled: true,
              order: 0,
              durationMs: 6000,
              config: {
                url: "https://example.com/hook",
                action: "status",
                headersJson: "",
                bodyJson: "",
                token: "",
                tokenHeader: "Authorization",
                refreshIntervalMs: 300000,
                ttlMs: 86400000
              }
            }
          ]
        })
      ],
      "pixelflux-tiles.json",
      {
        type: "application/json"
      }
    );

    fireEvent.change(fileInput as HTMLInputElement, {
      target: {
        files: [backupFile]
      }
    });

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/apps/import",
        expect.objectContaining({
          method: "POST"
        })
      );
    });

    expect(await screen.findByText("Imported 1 tile.")).toBeInTheDocument();
  });
});
