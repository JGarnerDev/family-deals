import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "jeff-ui/tokens.css";
import "jeff-ui/base.css";
import { App } from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
