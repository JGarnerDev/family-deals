import {
  Card,
  Chip,
  Column,
  Field,
  RadioGroup,
  Row,
  Text,
  TextField,
} from "@jgarnerdev/jeff-ui-native";
import { useState } from "react";
import { brandsIn, type Deals, type Size, sizeLabel, suggestSizes } from "../core/lib/deals";
import { isDay, type Setup } from "../core/lib/setup";
import { saveSetup, useSetup } from "../hooks/useSetup";

const PICKABLE: Size[] = ["N", "1", "2", "3", "4"];

export function SetupScreen({ deals, today }: { deals: Deals | null; today: string }) {
  const setup = useSetup();
  const [due, setDue] = useState(setup.dueDate);
  const set = (patch: Partial<Setup>) => saveSetup({ ...setup, ...patch });
  const suggested = suggestSizes({ dueDate: setup.dueDate, today }).map(sizeLabel).join(" and ");
  const brands = deals ? brandsIn(deals.offers) : [];
  const toggleBrand = (b: string, on: boolean) =>
    set({ brands: on ? [...setup.brands, b] : setup.brands.filter((x) => x !== b) });
  const typeDue = (v: string) => {
    setDue(v);
    if (isDay(v)) set({ dueDate: v });
  };

  return (
    <Column gap={4}>
      <Text tone="muted" size="sm">
        Saved on this phone only.
      </Text>
      <Card title="Baby">
        <Column gap={4}>
          <Field
            label="Due date"
            hint="Year-month-day, like 2026-12-25"
            error={isDay(due) ? undefined : "Not a date yet"}
          >
            <TextField
              label="Due date"
              hideLabel
              value={due}
              onChange={typeDue}
              placeholder="2026-12-25"
              autoCapitalize="none"
            />
          </Field>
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
        <Field label="Show only these (none picked = all)">
          <Row gap={2} wrap>
            {brands.map((b) => (
              <Chip
                key={b}
                label={b}
                pressed={setup.brands.includes(b)}
                onToggle={(on) => toggleBrand(b, on)}
              />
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
