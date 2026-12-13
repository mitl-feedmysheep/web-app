import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { InAppBrowserGate } from "./components/InAppBrowserGate";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <InAppBrowserGate>
      <App />
    </InAppBrowserGate>
  </StrictMode>
);
