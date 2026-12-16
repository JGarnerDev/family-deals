import { Badge, Notice, Row, Tabs } from "jeff-ui";
import { useDeals, useSize } from "../context";
import {
  type Flag,
  isStale,
  type Offer,
  type Size,
  sizeLabel,
  STALE_DAYS,
} from "../../phone/src/core/lib/deals";

/** The setup's sizes as segmented tabs; nothing when there is only one. */
export function SizeTabs() {
  const { sizes, size, pick } = useSize();
  if (sizes.length < 2) return null;
  return (
    <Tabs<Size>
      label="Size"
      variant="segmented"
      items={sizes.map((s) => ({ value: s, label: sizeLabel(s) }))}
      selected={size}
      onPick={(s) => s && pick(s)}
    />
  );
}

const FLAG_TONE: Record<Flag, "warn" | "muted" | "accent"> = {
  "members only": "accent",
  "count unclear": "warn",
  "size unclear": "warn",
  "unknown store": "muted",
};

export function FlagBadges({ offer }: { offer: Offer }) {
  if (offer.flags.length === 0 && offer.source !== "online") return null;
  return (
    <Row gap={1} wrap>
      {offer.source === "online" && (
        <Badge size="sm" tone="muted">
          online
        </Badge>
      )}
      {offer.flags.map((f) => (
        <Badge key={f} size="sm" tone={FLAG_TONE[f]}>
          {f}
        </Badge>
      ))}
    </Row>
  );
}

export function StaleNotice() {
  const { deals, now } = useDeals();
  if (!isStale({ updatedAt: deals.updated_at, now })) return null;
  return (
    <Notice tone="warn" size="sm">
      These prices are over {STALE_DAYS} days old, so some flyers have ended. Ask Jeff to refresh.
    </Notice>
  );
}
