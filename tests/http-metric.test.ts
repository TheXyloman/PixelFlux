import { extractValueByPath, parseHeadersJson } from "../src/server/providers/http-metric";

describe("http metric helpers", () => {
  it("extracts nested values by dot-path", () => {
    const input = {
      stats: {
        totals: {
          views: 42
        }
      }
    };

    expect(extractValueByPath(input, "stats.totals.views")).toBe(42);
  });

  it("parses header JSON into string values", () => {
    expect(parseHeadersJson('{"X-API-Key":"secret","Retry":2}')).toEqual({
      "X-API-Key": "secret",
      Retry: "2"
    });
  });

  it("rejects non-object headers JSON", () => {
    expect(() => parseHeadersJson('["bad"]')).toThrow(
      "Headers JSON must be an object."
    );
  });
});
