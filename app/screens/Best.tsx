import { Button, Card, Column, EmptyState, Heading, Row, RowButton, Text } from "jeff-ui";
import { useState } from "react";
import { useNavigate } from "react-router";
import { useDeals, useSetup, useSize } from "../context";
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
} from "../../phone/src/core/lib/deals";
import { filtersOf } from "../../phone/src/core/lib/setup";
import { FlagBadges, SizeTabs, StaleNotice } from "./parts";

const FIRST = 20;

function where(o: Offer, today: string): string {
  return [o.merchant, untilText(o.valid_to, today)].filter(Boolean).join(" · ");
}

export function Best() {
  const { deals, today } = useDeals();
  const setup = useSetup();
  const { size } = useSize();
  const navigate = useNavigate();
  const [all, setAll] = useState(false);
  const offers = offersFor(deals.offers, { size, filters: filtersOf(setup), today });
  const [top, ...rest] = offers;
  const shown = all ? rest : rest.slice(0, FIRST);
  const open = (o: Offer) => navigate(`/deal/${o.id}`);

  return (
    <Column gap={4}>
      <StaleNotice />
      <SizeTabs />
      {top === undefined ? (
        <EmptyState>No diaper deals for this size right now. Try another size or brand.</EmptyState>
      ) : (
        <>
          <Card variant="glow" title="Cheapest this week">
            <Column gap={2}>
              <Row justify="between" align="baseline">
                <Heading level={2} size="lg">
                  {title(top)}
                </Heading>
                <Text size="xl" strong numeric>
                  {centsText(top)}
                </Text>
              </Row>
              <Text>
                {money(top.price)} · {countText(top)} · {sizesText(top)}
                {savingPct(top) !== null && ` · ${savingPct(top)}% off`}
              </Text>
              <Text tone="muted" size="sm">
                {where(top, today)}
              </Text>
              <FlagBadges offer={top} />
              <Row>
                <Button variant="primary" onClick={() => open(top)}>
                  See the deal
                </Button>
              </Row>
            </Column>
          </Card>
          <Column gap={1}>
            <Text tone="muted" size="sm">
              Then, per diaper:
            </Text>
            {shown.map((o) => (
              <RowButton
                key={o.id}
                title={title(o)}
                sub={
                  <Column gap={1}>
                    <span>
                      {money(o.price)} · {countText(o)} · {where(o, today)}
                    </span>
                    <FlagBadges offer={o} />
                  </Column>
                }
                end={
                  <Text strong numeric>
                    {centsText(o)}
                  </Text>
                }
                onClick={() => open(o)}
              />
            ))}
            {!all && rest.length > FIRST && (
              <Button variant="ghost" onClick={() => setAll(true)}>
                Show all {offers.length}
              </Button>
            )}
          </Column>
        </>
      )}
    </Column>
  );
}
