import {
  fetchWebhookMetricState
} from "../src/server/providers/webhook-metric";

describe("webhook metric provider", () => {
  it("posts to the configured webhook URL with an action header and reads icon/data", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ icon: "check", data: "OK" }), {
        status: 200,
        headers: {
          "Content-Type": "application/json"
        }
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const state = await fetchWebhookMetricState({
      url: "https://example.com/hook",
      action: "deploy_status",
      headersJson: '{"X-App":"PixelFlux"}',
      bodyJson: '{"ping":true}',
      token: "",
      tokenHeader: "Authorization",
      refreshIntervalMs: 60000,
      ttlMs: 120000
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://example.com/hook",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          action: "deploy_status",
          "X-App": "PixelFlux",
          "Content-Type": "application/json"
        }),
        body: JSON.stringify({ ping: true })
      })
    );
    expect(state.icon).toBe("check");
    expect(state.data).toBe("OK");
  });
});
