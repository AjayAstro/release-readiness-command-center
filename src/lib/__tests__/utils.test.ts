import { describe, it, expect } from "vitest";
import { percent, plural, relativeDays, formatDate, timeAgo } from "../utils";

describe("percent", () => {
  it("formats a fraction as a whole-number percentage", () => {
    expect(percent(0)).toBe("0%");
    expect(percent(0.5)).toBe("50%");
    expect(percent(1)).toBe("100%");
    expect(percent(0.856)).toBe("86%");
  });
});

describe("plural", () => {
  it("uses the singular form for one", () => {
    expect(plural(1, "test")).toBe("1 test");
  });
  it("pluralises other counts", () => {
    expect(plural(0, "test")).toBe("0 tests");
    expect(plural(3, "defect")).toBe("3 defects");
  });
  it("supports an explicit plural form", () => {
    expect(plural(2, "is", "are")).toBe("2 are");
  });
});

describe("relativeDays", () => {
  const now = new Date("2026-07-01T12:00:00Z");
  it("describes today, tomorrow and yesterday", () => {
    expect(relativeDays(new Date("2026-07-01T20:00:00Z"), now)).toBe("today");
    expect(relativeDays(new Date("2026-07-02T12:00:00Z"), now)).toBe("tomorrow");
    expect(relativeDays(new Date("2026-06-30T12:00:00Z"), now)).toBe("yesterday");
  });
  it("describes future and past spans", () => {
    expect(relativeDays(new Date("2026-07-06T12:00:00Z"), now)).toBe("in 5 days");
    expect(relativeDays(new Date("2026-06-26T12:00:00Z"), now)).toBe("5 days ago");
  });
});

describe("formatDate", () => {
  it("formats a date to a readable label", () => {
    expect(formatDate(new Date("2026-07-04T00:00:00Z"))).toMatch(/2026/);
  });
});

describe("timeAgo", () => {
  const now = new Date("2026-07-01T12:00:00Z");
  it("returns a coarse relative label", () => {
    expect(timeAgo(new Date("2026-07-01T11:59:30Z"), now)).toBe("just now");
    expect(timeAgo(new Date("2026-07-01T11:00:00Z"), now)).toBe("1h ago");
    expect(timeAgo(new Date("2026-06-29T12:00:00Z"), now)).toBe("2d ago");
  });
});
