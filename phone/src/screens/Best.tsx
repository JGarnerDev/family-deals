import {
  Button,
  Card,
  Column,
  EmptyState,
  Heading,
  Row,
  RowButton,
  Text,
} from "@jgarnerdev/jeff-ui-native";
import { useState } from "react";
import { View } from "react-native";
import {
  centsText,
  countText,
  money,
  type Offer,
  offersFor,
  savingPct,
  sizesText,
  title,
  untilText,
} from "../core/lib/deals";
import { filtersOf } from "../core/lib/setup";
import { FlagBadges, type ScreenProps, SizeTabs, StaleNotice } from "./parts";

const FIRST = 20;

function where(o: Offer, today: string): string {
  return [o.merchant, untilText(o.valid_to, today)].filter(Boolean).join(" · ");
}

export function Best(p: ScreenProps) {
  const { deals, today, setup, size, onOpen } = p;
  const [all, setAll] = useState(false);
  const offers = offersFor(deals.offers, { size, filters: filtersOf(setup), today });
  const [top, ...rest] = offers;
  const shown = all ? rest : rest.slice(0, FIRST);
  const pct = top ? savingPct(top) : null;

  return (
    <Column gap={4}>
      <StaleNotice {...p} />
      <SizeTabs {...p} />
      {top === undefined ? (
        <EmptyState>No diaper deals for this size right now. Try another size or brand.</EmptyState>
      ) : (
        <>
          <Card title="Cheapest this week">
            <Column gap={2}>
              <Row justify="between" align="baseline" gap={2}>
                <View style={{ flex: 1 }}>
                  <Heading level={2} size="lg">
                    {title(top)}
                  </Heading>
                </View>
                <Text size="xl" weight="bold">
                  {centsText(top)}
                </Text>
              </Row>
              <Text>
                {`${money(top.price)} · ${countText(top)} · ${sizesText(top)}`}
                {pct !== null && ` · ${pct}% off`}
              </Text>
              <Text tone="muted" size="sm">
                {where(top, today)}
              </Text>
              <FlagBadges offer={top} />
              <Button label="See the deal" onPress={() => onOpen(top.id)} />
            </Column>
          </Card>
          <Column gap={2}>
            <Text tone="muted" size="sm">
              Then, per diaper:
            </Text>
            {shown.map((o) => (
              <RowButton
                key={o.id}
                title={title(o)}
                sub={`${money(o.price)} · ${countText(o)} · ${where(o, today)}${
                  o.flags.length ? ` · ${o.flags.join(", ")}` : ""
                }`}
                end={<Text weight="bold">{centsText(o)}</Text>}
                onPress={() => onOpen(o.id)}
              />
            ))}
            {!all && rest.length > FIRST && (
              <Button
                variant="outline"
                label={`Show all ${offers.length}`}
                onPress={() => setAll(true)}
              />
            )}
          </Column>
        </>
      )}
    </Column>
  );
}
