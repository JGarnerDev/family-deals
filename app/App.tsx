import { AppShell, Card, PageHeader, Text } from "jeff-ui";

// The look comes from jeff-ui: lay out with its primitives and components, and
// pick a theme with data-theme in index.html. Any app CSS is for what jeff-ui
// doesn't cover yet, and that is a jeff-ui TODO first.
export function App() {
  return (
    <AppShell header={<PageHeader title="Family Deals" />}>
      <Card title="Start here">
        <Text>
          Finds the cheapest diapers (and later other baby and household items) near Laura and Joe
          in Montreal, ranked by unit price, as a phone app.
        </Text>
      </Card>
    </AppShell>
  );
}
