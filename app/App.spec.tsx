import { renderToString } from "react-dom/server";
import { expect, test } from "vitest";
import { App } from "./App";

// A smoke test: the app renders with jeff-ui, compiled as the browser runs it.
test("App renders its title", () => {
  expect(renderToString(<App />)).toContain("Family Deals");
});
