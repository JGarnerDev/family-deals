import { Text, ThemeProvider, themes } from "@jgarnerdev/jeff-ui-native";
import { StatusBar } from "expo-status-bar";
import { Suspense, use } from "react";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ready } from "./core/storage";

const loaded = ready ?? Promise.resolve();

export function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider theme={themes.graphite}>
        <StatusBar style="light" />
        <Suspense fallback={<Centered text="Opening…" />}>
          <Deals />
        </Suspense>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function Centered({ text }: { text: string }) {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <Text tone="muted">{text}</Text>
    </View>
  );
}

// Imported only once storage is ready, so the hooks' first reads find it loaded.
const shell = loaded.then(() => import("./Shell"));

function Deals() {
  const { Shell } = use(shell);
  return <Shell />;
}
