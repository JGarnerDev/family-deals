import { Card, Chip, Column, Field, RadioGroup, Row, Text, TextInput } from "jeff-ui";
import { useDeals, useSetup } from "../context";
import { brandsIn, type Size, sizeLabel, suggestSizes } from "../../phone/src/core/lib/deals";
import type { Setup } from "../../phone/src/core/lib/setup";
import { saveSetup } from "../setupStore";

const PICKABLE: Size[] = ["N", "1", "2", "3", "4"];

export function SetupScreen() {
  const { deals, today } = useDeals();
  const setup = useSetup();
  const set = (patch: Partial<Setup>) => saveSetup({ ...setup, ...patch });
  const suggested = suggestSizes({ dueDate: setup.dueDate, today }).map(sizeLabel).join(" and ");
  const brands = brandsIn(deals.offers);
  const toggleBrand = (b: string, on: boolean) =>
    set({ brands: on ? [...setup.brands, b] : setup.brands.filter((x) => x !== b) });

  return (
    <Column gap={4}>
      <Text tone="muted" size="sm">
        Saved on this phone only.
      </Text>
      <Card title="Baby">
        <Column gap={4}>
          <TextInput
            type="date"
            label="Due date"
            value={setup.dueDate}
            onChange={(v) => v && set({ dueDate: v })}
          />
          <RadioGroup<Setup["size"]>
            label="Size"
            value={setup.size}
            onChange={(size) => set({ size })}
            options={[
              { value: "auto", label: `From the due date (now ${suggested})` },
              ...PICKABLE.map((s) => ({ value: s, label: sizeLabel(s) })),
            ]}
          />
          <Text size="sm" tone="muted">
            Babies outgrow Newborn in a few weeks: don't stock up on it.
          </Text>
        </Column>
      </Card>
      <Card title="Brands">
        <Field label="Show only these (none picked = all)" group>
          <Row gap={2} wrap>
            {brands.map((b) => (
              <Chip
                key={b}
                pressed={setup.brands.includes(b)}
                onToggle={(on) => toggleBrand(b, on)}
              >
                {b}
              </Chip>
            ))}
          </Row>
        </Field>
      </Card>
      <Card title="Stores">
        <Column gap={3}>
          <RadioGroup<Setup["costco"]>
            label="Costco membership"
            value={setup.costco}
            onChange={(costco) => set({ costco })}
            options={[
              { value: "unknown", label: "Not sure (show Costco, tagged members only)" },
              { value: "yes", label: "Yes" },
              { value: "no", label: "No (hide Costco)" },
            ]}
          />
          <Text size="sm" tone="muted">
            Amazon prices are without Prime. Stores are the chains within about 10 km of Sherbrooke
            metro.
          </Text>
        </Column>
      </Card>
    </Column>
  );
}
