import { Card, Column, DescriptionList, EmptyState, Link, Notice, Row, Stat, Text } from "jeff-ui";
import { useParams } from "react-router";
import { useDeals } from "../context";
import {
  centsText,
  countText,
  dayText,
  directionsUrl,
  type Flag,
  money,
  type Offer,
  savingPct,
  sizesText,
  title,
} from "../../phone/src/core/lib/deals";
import { FlagBadges } from "./parts";

const FLAG_HELP: Record<Flag, string> = {
  "members only": "Costco needs a membership. Shown in case you have one; hide it in Setup.",
  "count unclear":
    "The flyer gives a range of pack sizes, so the price per diaper is a range. Check the pack.",
  "size unclear": 'The flyer says "selected sizes": check that your size is on sale.',
  "unknown store": "A store we don't track yet. Check where it is before you go.",
};

const SOURCE: Record<Offer["source"], string> = {
  flyer: "this week's flyer",
  online: "the store's website",
  regular: "a shelf price we noted",
};

function validText(o: Offer): string {
  if (o.source === "regular") return `price seen ${dayText(o.valid_from)}`;
  if (!o.valid_to) return o.valid_from ? `from ${dayText(o.valid_from)}` : "no end date";
  return `${o.valid_from ? dayText(o.valid_from) : "now"} to ${dayText(o.valid_to)}`;
}

export function Deal() {
  const { id } = useParams();
  const { deals } = useDeals();
  const o = deals.offers.find((x) => x.id === id);
  if (!o) {
    return (
      <EmptyState action={<Link href="#/">Back to the best deals</Link>}>
        This deal isn't in this week's prices any more.
      </EmptyState>
    );
  }
  const store = o.store_id ? deals.stores[o.store_id] : undefined;
  const pct = savingPct(o);
  const items = [
    { term: "Price", value: `${money(o.price)} for ${countText(o)}` },
    { term: "Size", value: sizesText(o) },
    { term: "When", value: validText(o) },
    ...(o.original_price && pct !== null
      ? [{ term: "Was", value: `${money(o.original_price)} (${pct}% off)` }]
      : []),
    ...(o.sale_story ? [{ term: "Deal", value: o.sale_story }] : []),
    { term: "From", value: SOURCE[o.source] },
    { term: "Listed as", value: o.name },
  ];
  const inStore = o.source !== "online" && (store?.channels.includes("store") ?? true);

  return (
    <Column gap={4}>
      <Link href="#/">← Best now</Link>
      <Card title={title(o)}>
        <Column gap={3}>
          <Row justify="between" align="center">
            <Text strong>{o.merchant}</Text>
            <Stat label="per diaper" value={centsText(o)} />
          </Row>
          <FlagBadges offer={o} />
          <DescriptionList layout="inline" items={items} />
          {o.source === "online" && store?.free_shipping_over != null && (
            <Text size="sm" tone="muted">
              Free shipping over {money(store.free_shipping_over)}.
            </Text>
          )}
          <Row gap={2} wrap>
            {inStore && (
              <Link
                variant="button"
                href={directionsUrl(o.merchant)}
                target="_blank"
                rel="noreferrer"
              >
                Directions
              </Link>
            )}
            {store?.website && (
              <Link variant="button" href={store.website} target="_blank" rel="noreferrer">
                {o.source === "online" ? "Open the shop" : "Store website"}
              </Link>
            )}
          </Row>
        </Column>
      </Card>
      {o.flags.map((f) => (
        <Notice key={f} tone={f === "members only" ? "accent" : "warn"} size="sm">
          {FLAG_HELP[f]}
        </Notice>
      ))}
    </Column>
  );
}
