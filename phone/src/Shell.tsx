// The frame: the header (updated when, Setup), the two tabs at the bottom, a
// deal opened full screen as an Overlay, and Setup as a Modal. The size being
// looked at is shared by both tabs.

import {
  BottomBar,
  EmptyState,
  IconButton,
  Modal,
  Overlay,
  PageHeader,
  Spinner,
  Tabs,
  Text,
  useTheme,
} from "@jgarnerdev/jeff-ui-native";
import { useState } from "react";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { agoText, type Size, title } from "./core/lib/deals";
import { sizesFor } from "./core/lib/setup";
import { useDeals } from "./hooks/useDeals";
import { useSetup } from "./hooks/useSetup";
import { Page } from "./Page";
import { Best } from "./screens/Best";
import { Compare } from "./screens/Compare";
import { Deal } from "./screens/Deal";
import { SetupScreen } from "./screens/SetupScreen";

const TABS = [
  { value: "best", label: "Best now" },
  { value: "compare", label: "Compare" },
] as const;

type Tab = (typeof TABS)[number]["value"];

export function Shell() {
  const theme = useTheme();
  const { deals, error, loading, now, today, refresh } = useDeals();
  const setup = useSetup();
  const [tab, setTab] = useState<Tab>("best");
  const [asked, setAsked] = useState<Size | null>(null);
  const [dealId, setDealId] = useState<string | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);

  const sizes = sizesFor(setup, today);
  const size = sizes.find((s) => s === asked) ?? sizes[0]!;
  const deal = deals?.offers.find((o) => o.id === dealId);
  const screen = {
    deals,
    error,
    today,
    now,
    setup,
    sizes,
    size,
    onSize: setAsked,
    onOpen: setDealId,
  };

  return (
    <>
      <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: theme.bg }}>
        <View style={{ paddingHorizontal: 16 }}>
          <PageHeader title="Family Deals">
            {deals && (
              <Text size="sm" tone="muted">
                updated {agoText({ since: deals.updated_at, now })}
              </Text>
            )}
            <IconButton icon="settings" label="Setup" onPress={() => setSetupOpen(true)} />
          </PageHeader>
        </View>
        <View style={{ flex: 1 }}>
          {deals === null ? (
            loading ? (
              <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                <Spinner label="Loading this week's prices" />
              </View>
            ) : (
              <Page refreshing={loading} onRefresh={refresh}>
                <EmptyState tone="err">
                  {`Couldn't load this week's prices (${error}). Check the connection and pull down to try again.`}
                </EmptyState>
              </Page>
            )
          ) : (
            <Page refreshing={loading} onRefresh={refresh}>
              {tab === "best" ? (
                <Best {...screen} deals={deals} />
              ) : (
                <Compare {...screen} deals={deals} />
              )}
            </Page>
          )}
        </View>
        <BottomBar>
          <View style={{ flex: 1 }}>
            <Tabs<Tab>
              label="Screens"
              items={[...TABS]}
              selected={tab}
              onPick={(next) => next !== null && setTab(next)}
            />
          </View>
        </BottomBar>
      </SafeAreaView>

      <Overlay
        open={deal !== undefined}
        title={deal ? title(deal) : ""}
        exitLabel="Back"
        onExit={() => setDealId(null)}
      >
        {deal && deals && <Deal offer={deal} deals={deals} />}
      </Overlay>
      <Modal open={setupOpen} title="Setup" onClose={() => setSetupOpen(false)}>
        <SetupScreen deals={deals} today={today} />
      </Modal>
    </>
  );
}
