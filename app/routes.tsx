import { AppShell, PageHeader, Tabs, Text } from "jeff-ui";
import { Outlet, type RouteObject, useLocation, useNavigate } from "react-router";
import { useDeals } from "./context";
import { agoText } from "./lib/deals";
import { Best } from "./screens/Best";
import { Compare } from "./screens/Compare";
import { Deal } from "./screens/Deal";
import { SetupScreen } from "./screens/SetupScreen";

const TABS = [
  { value: "/", label: "Best now" },
  { value: "/compare", label: "Compare" },
  { value: "/setup", label: "Setup" },
] as const;

type Tab = (typeof TABS)[number]["value"];

function tabOf(pathname: string): Tab {
  return TABS.find((t) => t.value !== "/" && pathname.startsWith(t.value))?.value ?? "/";
}

function Layout() {
  const { deals, now } = useDeals();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  return (
    <AppShell
      header={
        <PageHeader title="Family Deals">
          <Text size="sm" tone="muted">
            updated {agoText({ since: deals.updated_at, now })}
          </Text>
        </PageHeader>
      }
      nav={
        <Tabs<Tab>
          label="Screens"
          variant="bar"
          items={TABS}
          selected={tabOf(pathname)}
          // Keep ?size= between Best and Compare.
          onPick={(t) => navigate({ pathname: t ?? "/", search: t === "/setup" ? "" : search })}
        />
      }
    >
      <Outlet />
    </AppShell>
  );
}

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { index: true, element: <Best /> },
      { path: "deal/:id", element: <Deal /> },
      { path: "compare", element: <Compare /> },
      { path: "setup", element: <SetupScreen /> },
      { path: "*", element: <Best /> },
    ],
  },
];
