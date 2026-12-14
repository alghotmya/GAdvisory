import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { ControlTowerProvider } from "./controlTower/ControlTowerContext";
import { CsmProvider } from "./csm/CsmContext";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ControlTowerProvider>
      <CsmProvider>
        <App />
      </CsmProvider>
    </ControlTowerProvider>
  </StrictMode>,
);
