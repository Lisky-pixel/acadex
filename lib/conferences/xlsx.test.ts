import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { columnName, toXlsx } from "./xlsx";

describe("xlsx", () => {
  it("names columns as Excel does", () => {
    expect(columnName(0)).toBe("A");
    expect(columnName(25)).toBe("Z");
    expect(columnName(26)).toBe("AA");
    expect(columnName(701)).toBe("ZZ");
  });

  it("writes a workbook whose sheet holds every value, as text never as formulas", () => {
    const bytes = toXlsx(
      "Papers",
      ["Title", "Score"],
      [
        ['=HYPERLINK("x")', 3],
        ["A & B", null],
      ],
    );
    const files = unzipSync(bytes);
    expect(Object.keys(files)).toContain("xl/worksheets/sheet1.xml");
    const sheet = strFromU8(files["xl/worksheets/sheet1.xml"]!);
    expect(sheet).toContain("<v>3</v>");
    expect(sheet).toContain("=HYPERLINK(&quot;x&quot;)");
    expect(sheet).not.toContain("<f>");
    expect(sheet).toContain("A &amp; B");
    expect(strFromU8(files["xl/workbook.xml"]!)).toContain('name="Papers"');
  });
});
