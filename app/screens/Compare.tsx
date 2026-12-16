import { Column, EmptyState, Table, Text } from "jeff-ui";
import { useNavigate } from "react-router";
import { useDeals, useSetup, useSize } from "../context";
import { type BrandRow, byBrand, offersFor, sizeLabel } from "../../phone/src/core/lib/deals";
import { filtersOf } from "../../phone/src/core/lib/setup";
import { SizeTabs, StaleNotice } from "./parts";

function cents(c: number): string {
  return `${c.toFixed(1)}¢`;
}

export function Compare() {
  const { deals, today } = useDeals();
  const setup = useSetup();
  const { size } = useSize();
  const navigate = useNavigate();
  const offers = offersFor(deals.offers, { size, filters: filtersOf(setup), today });
  const rows = byBrand(offers, deals.stores);

  return (
    <Column gap={4}>
      <StaleNotice />
      <SizeTabs />
      <Text tone="muted" size="sm">
        {sizeLabel(size)}: where each brand is cheapest, per diaper. Packs with an exact count only.
      </Text>
      {rows.length === 0 ? (
        <EmptyState>No packs with an exact count for this size right now.</EmptyState>
      ) : (
        <Table<BrandRow>
          rows={rows}
          rowKey={(r) => r.brand}
          onRowClick={(r) => navigate(`/deal/${r.stores[0]!.offerId}`)}
          columns={[
            {
              key: "brand",
              header: "Brand",
              cell: (r) => <Text strong>{r.brand}</Text>,
            },
            {
              key: "best",
              header: "Cheapest at",
              cell: (r) => (
                <Column gap={0}>
                  <Text>{r.stores[0]!.name}</Text>
                  <Text strong numeric tone="ok">
                    {cents(r.stores[0]!.cents)}
                  </Text>
                </Column>
              ),
            },
            {
              key: "next",
              header: "Next best",
              cell: (r) =>
                r.stores[1] ? (
                  <Column gap={0}>
                    <Text tone="muted">{r.stores[1].name}</Text>
                    <Text numeric tone="muted">
                      {cents(r.stores[1].cents)}
                    </Text>
                  </Column>
                ) : (
                  <Text tone="muted">only here</Text>
                ),
            },
          ]}
        />
      )}
      {rows[0] && (
        <Text size="sm">
          If you only buy {rows[0].brand}, go to {rows[0].stores[0]!.name}.
        </Text>
      )}
    </Column>
  );
}
