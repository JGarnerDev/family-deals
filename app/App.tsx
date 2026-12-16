import { EmptyState, Spinner } from "jeff-ui";
import { Suspense, use, useState } from "react";
import { createHashRouter, RouterProvider } from "react-router";
import { DealsContext, type DealsValue, todayIso } from "./context";
import { type Loaded, loadDeals } from "../phone/src/core/lib/deals";
import { routes } from "./routes";

const DEALS_URL = `${import.meta.env.BASE_URL}data/deals.json`;

// Hash URLs (#/deal/abc), so GitHub Pages serves index.html for every screen.
function Router({ value }: { value: DealsValue }) {
  const [router] = useState(() => createHashRouter(routes));
  return (
    <DealsContext value={value}>
      <RouterProvider router={router} />
    </DealsContext>
  );
}

function Ready({
  loading,
  opened,
}: {
  loading: Promise<Loaded>;
  opened: Omit<DealsValue, "deals">;
}) {
  const loaded = use(loading);
  if (!loaded.ok) {
    return (
      <EmptyState tone="err">
        Couldn't load this week's prices ({loaded.error}). Check the connection and reopen the app.
      </EmptyState>
    );
  }
  return <Router value={{ ...opened, deals: loaded.deals }} />;
}

export function App() {
  const [loading] = useState(() => loadDeals(DEALS_URL));
  const [opened] = useState(() => ({ today: todayIso(), now: Date.now() }));
  return (
    <Suspense fallback={<Spinner />}>
      <Ready loading={loading} opened={opened} />
    </Suspense>
  );
}
