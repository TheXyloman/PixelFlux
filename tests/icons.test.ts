import { getIconBitmap, listIconCatalog } from "../src/shared/display/icons";
import { PIXEL_TONES } from "../src/shared/display/palette";

describe("icon catalog", () => {
  it("includes the expanded webhook icon set", () => {
    const iconIds = listIconCatalog().map((icon) => icon.id);

    expect(iconIds).toEqual(
      expect.arrayContaining([
        "info",
        "calendar",
        "calendar_day",
        "calendar_check",
        "instagram",
        "discord",
        "screen",
        "at",
        "train"
      ])
    );
  });

  it("renders the info icon with a light-blue dot and white stem", () => {
    const bitmap = getIconBitmap("info");
    const values = bitmap.flat();

    expect(values).toContain(PIXEL_TONES.lightBlue);
    expect(values).toContain(PIXEL_TONES.white);
  });

  it("renders the train icon with roundel-style red and blue pixels", () => {
    const bitmap = getIconBitmap("train");
    const values = bitmap.flat();

    expect(values).toContain(PIXEL_TONES.red);
    expect(values).toContain(PIXEL_TONES.blue);
  });
});
