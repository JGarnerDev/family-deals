import { readFileSync } from "node:fs";
import { renderToString } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, test } from "vitest";
import { DealsContext } from "./context";
import type { Deals } from "../phone/src/core/lib/deals";
import { routes, tabOf } from "./routes";

// The screens, rendered with the committed deals.json as the phone would get it.
const deals = JSON.parse(
  readFileSync(new URL("./public/data/deals.json", import.meta.url), "utf-8"),
) as Deals;
const value = { deals, today: "2026-11-30", now: Date.parse(deals.updated_at) };

function render(path: string): string {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  return renderToString(
    <DealsContext value={value}>
      <RouterProvider router={router} />
    </DealsContext>,
  );
}

test("Best now shows the cheapest deal and the tabs", () => {
  const html = render("/");
  expect(html).toContain("Cheapest this week");
  expect(html).toContain("Compare");
  expect(html).toContain("¢");
});

test("a deal opens by id", () => {
  const o = deals.offers[0]!;
  const html = render(`/deal/${o.id}`);
  expect(html).toContain(o.merchant);
  expect(html).toContain("per diaper");
});

test("an unknown deal says so", () => {
  expect(render("/deal/nope")).toContain("any more");
});

test("Compare and Setup render", () => {
  expect(render("/compare")).toContain("Cheapest at");
  expect(render("/setup")).toContain("Costco membership");
});

test("the Setup gear lights no tab", () => {
  expect(tabOf("/setup")).toBeNull();
  expect(tabOf("/compare")).toBe("/compare");
  expect(tabOf("/deal/x")).toBe("/");
});
