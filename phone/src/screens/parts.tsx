import { Badge, Notice, Row, Tabs } from "@jgarnerdev/jeff-ui-native";
import {
  type Deals,
  type Flag,
  isStale,
  type Offer,
  type Size,
  sizeLabel,
  STALE_DAYS,
} from "../core/lib/deals";
import type { Setup } from "../core/lib/setup";

/** What the two tabs get from the shell. */
export interface ScreenProps {
  deals: Deals;
  /** Why the last fetch failed; the saved copy is showing. */
  error: string | null;
  today: string;
  now: number;
  setup: Setup;
  sizes: Size[];
  size: Size;
  onSize: (size: Size) => void;
  onOpen: (offerId: string) => void;
}

/** The setup's sizes as segmented tabs; nothing when there is only one. */
export function SizeTabs({ sizes, size, onSize }: Pick<ScreenProps, "sizes" | "size" | "onSize">) {
  if (sizes.length < 2) return null;
  return (
    <Tabs<Size>
      label="Size"
      variant="segmented"
      items={sizes.map((s) => ({ value: s, label: sizeLabel(s) }))}
      selected={size}
      onPick={(s) => s && onSize(s)}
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

/** Old prices, or no connection (the saved copy is showing). */
export function StaleNotice({ deals, error, now }: Pick<ScreenProps, "deals" | "error" | "now">) {
  if (isStale({ updatedAt: deals.updated_at, now })) {
    return (
      <Notice tone="warn" size="sm">
        {`These prices are over ${STALE_DAYS} days old, so some flyers have ended. Ask Jeff to refresh.`}
      </Notice>
    );
  }
  if (error) {
    return (
      <Notice tone="muted" size="sm">
        No connection, so these are the prices saved on the phone. Pull down to try again.
      </Notice>
    );
  }
  return null;
}
