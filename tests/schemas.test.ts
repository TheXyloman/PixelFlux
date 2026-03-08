import { parseAppConfig } from "../src/server/schemas";

describe("parseAppConfig", () => {
  it("normalizes legacy webhook config into the n8n outbound shape", () => {
    const config = parseAppConfig("webhook_metric", {
      label: "Legacy Hook",
      valuePath: "value",
      labelPath: "label",
      ttlMs: 60000,
      token: "abc123"
    });

    expect(config).toMatchObject({
      url: "",
      action: "status",
      token: "abc123",
      refreshIntervalMs: 5 * 60 * 1000,
      ttlMs: 60000
    });
  });

  it("allows empty draft http metric config for newly created tiles", () => {
    const config = parseAppConfig("http_metric", {
      url: "",
      title: "Metric",
      jsonPath: "",
      headersJson: "",
      token: "",
      tokenHeader: "Authorization",
      refreshIntervalMs: 5 * 60 * 1000,
      ttlMs: 20 * 60 * 1000
    });

    expect(config).toMatchObject({
      url: "",
      title: "Metric",
      jsonPath: ""
    });
  });

  it("supports calendar upload config while preserving url mode compatibility", () => {
    const config = parseAppConfig("calendar", {
      uploadedFilePath: "/tmp/private.ics",
      uploadedFileName: "private.ics"
    });

    expect(config).toMatchObject({
      sourceMode: "upload",
      icsUrl: "",
      uploadedFilePath: "/tmp/private.ics",
      uploadedFileName: "private.ics"
    });
  });
});
