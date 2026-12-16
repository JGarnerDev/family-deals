import { Column, EmptyState, Table, Text, toneColor, useTheme } from "@jgarnerdev/jeff-ui-native";
import { type BrandRow, byBrand, offersFor, sizeLabel } from "../core/lib/deals";
import { filtersOf } from "../core/lib/setup";
import { type ScreenProps, SizeTabs, StaleNotice } from "./parts";

function cents(c: number): string {
  return `${c.toFixed(1)}¢`;
}

export function Compare(p: ScreenProps) {
  const { deals, today, setup, size, onOpen } = p;
  const theme = useTheme();
  const offers = offersFor(deals.offers, { size, filters: filtersOf(setup), today });
  const rows = byBrand(offers, deals.stores);

  return (
    <Column gap={4}>
      <StaleNotice {...p} />
      <SizeTabs {...p} />
      <Text tone="muted" size="sm">
        {`${sizeLabel(size)}: where each brand is cheapest, per diaper. Packs with an exact count only.`}
      </Text>
      {rows.length === 0 ? (
        <EmptyState>No packs with an exact count for this size right now.</EmptyState>
      ) : (
        <Table<BrandRow>
          rows={rows}
          rowKey={(r) => r.brand}
          onRowPress={(r) => onOpen(r.stores[0]!.offerId)}
          columns={[
            {
              key: "brand",
              header: "Brand",
              cell: (r) => <Text weight="bold">{r.brand}</Text>,
            },
            {
              key: "best",
              header: "Cheapest at",
              cell: (r) => (
                <Column gap={0}>
                  <Text>{r.stores[0]!.name}</Text>
                  <Text weight="bold" color={toneColor(theme, "ok")}>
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
                    <Text tone="muted">{cents(r.stores[1].cents)}</Text>
                  </Column>
                ) : (
                  <Text tone="muted">only here</Text>
                ),
            },
          ]}
        />
      )}
      {rows[0] && (
        <Text size="sm">{`If you only buy ${rows[0].brand}, go to ${rows[0].stores[0]!.name}.`}</Text>
      )}
    </Column>
  );
}
