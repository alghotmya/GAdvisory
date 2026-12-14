import { BrowserRouter, Link, NavLink, Navigate, Route, Routes } from "react-router-dom";
import { HomePage } from "./pages/HomePage";
import { LobDetailPage } from "./pages/LobDetailPage";
import { LobsPage } from "./pages/LobsPage";
import { ModulesPage } from "./pages/ModulesPage";
import { DashboardPage } from "./pages/DashboardPage";
import { FieldDictionaryPage } from "./pages/FieldDictionaryPage";
import { SystemDesignBlueprintPage } from "./pages/SystemDesignBlueprintPage";
import { PortfolioPage } from "./pages/csm/PortfolioPage";
import { ClientListPage } from "./pages/csm/ClientListPage";
import { Client360Page } from "./pages/csm/Client360Page";
import { FinancialPage } from "./pages/csm/FinancialPage";
import { OperationsPage } from "./pages/csm/OperationsPage";
import { OutcomesPage } from "./pages/csm/OutcomesPage";
import { CsmDesignPage } from "./pages/csm/CsmDesignPage";
import { DataDictionaryPage } from "./pages/csm/DataDictionaryPage";
import { CsmSidebar } from "./components/csm/CsmSidebar";
import "./App.css";

function Shell() {
  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <Link to="/" className="brand-link">
            <span className="brand-title">CSM Intelligence</span>
            <span className="brand-sub">Outcome as a service</span>
          </Link>
        </div>
        <nav className="nav nav-compact" aria-label="Primary">
          <NavLink to="/clients">Client 360</NavLink>
          <NavLink to="/outcomes">Outcomes</NavLink>
          <NavLink to="/financial">Financial</NavLink>
        </nav>
      </header>
      <div className="shell-body">
        <CsmSidebar />
        <main className="content">
          <Routes>
            <Route path="/" element={<PortfolioPage />} />
            <Route path="/portfolio" element={<Navigate to="/" replace />} />
            <Route path="/clients" element={<ClientListPage />} />
            <Route path="/clients/:id" element={<Client360Page />} />
            <Route path="/financial" element={<FinancialPage />} />
            <Route path="/operations" element={<OperationsPage />} />
            <Route path="/adoption" element={<Navigate to="/operations" replace />} />
            <Route path="/outcomes" element={<OutcomesPage />} />
            <Route path="/design" element={<CsmDesignPage />} />
            <Route path="/data-dictionary" element={<DataDictionaryPage />} />

            <Route path="/legacy" element={<HomePage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/lobs" element={<LobsPage />} />
            <Route path="/lobs/:id" element={<LobDetailPage />} />
            <Route
              path="/lookups"
              element={<Navigate to="/system-design#traceability-lookups" replace />}
            />
            <Route
              path="/relationships"
              element={<Navigate to="/system-design#traceability-lookups" replace />}
            />
            <Route path="/field-dictionary" element={<FieldDictionaryPage />} />
            <Route path="/system-design" element={<SystemDesignBlueprintPage />} />
            <Route path="/modules" element={<ModulesPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  );
}
