import { expect, test } from "vitest";
import { DEFAULT_SETUP, isDay, parseSetup, sizesFor } from "./setup";

test("parseSetup falls back field by field", () => {
  expect(parseSetup(null)).toEqual(DEFAULT_SETUP);
  expect(parseSetup("not json")).toEqual(DEFAULT_SETUP);
  expect(parseSetup('{"size":"2","costco":"maybe","dueDate":"Christmas","brands":[1]}')).toEqual({
    ...DEFAULT_SETUP,
    size: "2",
  });
  expect(parseSetup('{"brands":["Pampers"],"costco":"no","dueDate":"2026-12-20"}')).toEqual({
    ...DEFAULT_SETUP,
    brands: ["Pampers"],
    costco: "no",
    dueDate: "2026-12-20",
  });
});

test("sizesFor uses the picked size, or the due date's suggestion", () => {
  expect(sizesFor({ ...DEFAULT_SETUP, size: "3" }, "2026-11-30")).toEqual(["3"]);
  expect(sizesFor(DEFAULT_SETUP, "2026-11-30")).toEqual(["N", "1"]);
});

test("isDay takes real calendar days only", () => {
  expect(isDay("2026-12-25")).toBe(true);
  expect(isDay("2028-02-29")).toBe(true);
  expect(isDay("2026-02-31")).toBe(false);
  expect(isDay("2026-1-5")).toBe(false);
  expect(isDay("")).toBe(false);
});
