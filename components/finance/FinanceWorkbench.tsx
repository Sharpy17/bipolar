"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FinanceDatabase,
  FinanceOverview,
  FinanceSettings,
  OrderStatus,
  ScenarioAssumptions,
} from "@/lib/finance/types";
import "./finance.css";
import OverviewTab from "./OverviewTab";
import UnitEconomicsTab from "./UnitEconomicsTab";
import ScenarioTab from "./ScenarioTab";
import OrdersTab from "./OrdersTab";
import InputsTab from "./InputsTab";

type FinTab = "overview" | "unit" | "scenarios" | "orders" | "inputs";

export default function FinanceWorkbench() {
  const [tab, setTab] = useState<FinTab>("overview");
  const [db, setDb] = useState<FinanceDatabase | null>(null);
  const [overview, setOverview] = useState<FinanceOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const res = await fetch("/api/admin/finance", { cache: "no-store" });
    if (!res.ok) {
      setNotice("Failed to load financial model data.");
      setLoading(false);
      return;
    }
    const data = (await res.json()) as { db: FinanceDatabase; overview: FinanceOverview };
    setDb(data.db);
    setOverview(data.overview);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const hasDemo = useMemo(() => {
    if (!db) return false;
    return (
      db.capex.some((x) => x.isDemo) ||
      db.opex.some((x) => x.isDemo) ||
      db.batches.some((x) => x.isDemo) ||
      db.orders.some((x) => x.isDemo)
    );
  }, [db]);

  async function mutate(
    url: string,
    init: RequestInit,
    successMsg?: string
  ): Promise<void> {
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch(url, {
        ...init,
        headers: {
          "Content-Type": "application/json",
          ...(init.headers || {}),
        },
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(data.error || "Request failed");
      } else {
        if (data.db && data.overview) {
          setDb(data.db);
          setOverview(data.overview);
        } else {
          await loadAll();
        }
        if (successMsg) setNotice(successMsg);
      }
    } catch (e) {
      setNotice((e as Error).message || "Network error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDemoAction(action: "clear_demo" | "seed_demo") {
    await mutate(
      "/api/admin/finance",
      { method: "POST", body: JSON.stringify({ action }) },
      action === "clear_demo"
        ? "Demo finance entries removed. Ready for real data."
        : "Sample KOLOKO financial data loaded."
    );
  }

  async function handleSaveSettings(partial: Partial<FinanceSettings>) {
    await mutate(
      "/api/admin/finance/settings",
      { method: "PATCH", body: JSON.stringify(partial) },
      "Financial settings saved."
    );
  }

  async function handleSavePreset(
    presetKey: "pessimistic" | "base" | "optimistic",
    assumptions: ScenarioAssumptions
  ) {
    if (!db) return;
    await mutate(
      "/api/admin/finance/settings",
      {
        method: "PATCH",
        body: JSON.stringify({
          scenarios: {
            ...db.settings.scenarios,
            [presetKey]: assumptions,
          },
        }),
      },
      `Saved sandbox parameters to "${presetKey}" scenario.`
    );
  }

  if (loading || !db || !overview) {
    return (
      <div className="fin">
        <div className="main-wrap">
          <div className="empty-state">Loading KOLOKO financial model...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="fin">
      <div className="topbar">
        <div className="brand">
          <span className="brand-mark">FINANCE</span>
          <span className="brand-sub">P&amp;L · Payback · Forecast</span>
        </div>

        <nav className="nav-links">
          <button
            className={`nav-link ${tab === "overview" ? "active" : ""}`}
            onClick={() => setTab("overview")}
          >
            Overview
          </button>
          <button
            className={`nav-link ${tab === "unit" ? "active" : ""}`}
            onClick={() => setTab("unit")}
          >
            Unit Economics
            <span className="nav-count">{overview.batchMetrics.length}</span>
          </button>
          <button
            className={`nav-link ${tab === "scenarios" ? "active" : ""}`}
            onClick={() => setTab("scenarios")}
          >
            Scenarios
          </button>
          <button
            className={`nav-link ${tab === "orders" ? "active" : ""}`}
            onClick={() => setTab("orders")}
          >
            Orders
            <span className="nav-count">{db.orders.length}</span>
          </button>
          <button
            className={`nav-link ${tab === "inputs" ? "active" : ""}`}
            onClick={() => setTab("inputs")}
          >
            CAPEX / OPEX / Tax
          </button>
        </nav>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {hasDemo ? (
            <button
              className="btn btn-sm"
              onClick={() => handleDemoAction("clear_demo")}
              disabled={saving}
            >
              Clear Demo Data
            </button>
          ) : (
            <button
              className="btn btn-sm"
              onClick={() => handleDemoAction("seed_demo")}
              disabled={saving}
            >
              Load Sample Data
            </button>
          )}
        </div>
      </div>

      <main className="main-wrap">
        {hasDemo && (
          <div className="notice-strip">
            <span>
              Showing seeded sample data linked to your Sourcing items (Jun–Nov 2026) so every chart
              and ratio is live. Click <strong>Clear Demo Data</strong> anytime to start from zero.
            </span>
            <button
              className="btn btn-sm"
              onClick={() => handleDemoAction("clear_demo")}
              disabled={saving}
            >
              Clear Demo
            </button>
          </div>
        )}

        {notice && (
          <div className="notice-strip" style={{ borderColor: "var(--line-2)" }}>
            <span>{notice}</span>
            <button className="btn btn-ghost btn-sm" onClick={() => setNotice(null)}>
              ✕
            </button>
          </div>
        )}

        {tab === "overview" && <OverviewTab overview={overview} db={db} />}

        {tab === "unit" && (
          <UnitEconomicsTab
            overview={overview}
            saving={saving}
            onSaveBatch={(payload) =>
              mutate(
                "/api/admin/finance/batches",
                { method: "POST", body: JSON.stringify(payload) },
                "Purchase batch saved."
              )
            }
            onDeleteBatch={(id) =>
              mutate(
                `/api/admin/finance/batches?id=${encodeURIComponent(id)}`,
                { method: "DELETE" },
                "Batch deleted."
              )
            }
          />
        )}

        {tab === "scenarios" && (
          <ScenarioTab
            overview={overview}
            db={db}
            saving={saving}
            onSavePreset={handleSavePreset}
          />
        )}

        {tab === "orders" && (
          <OrdersTab
            db={db}
            overview={overview}
            saving={saving}
            onSaveOrder={(payload) =>
              mutate(
                "/api/admin/finance/orders",
                { method: "POST", body: JSON.stringify(payload) },
                "Order logged."
              )
            }
            onUpdateOrderStatus={(id: string, status: OrderStatus) =>
              mutate(
                "/api/admin/finance/orders",
                { method: "PATCH", body: JSON.stringify({ id, status }) },
                `Order updated to ${status}.`
              )
            }
            onDeleteOrder={(id) =>
              mutate(
                `/api/admin/finance/orders?id=${encodeURIComponent(id)}`,
                { method: "DELETE" },
                "Order deleted."
              )
            }
          />
        )}

        {tab === "inputs" && (
          <InputsTab
            db={db}
            overview={overview}
            saving={saving}
            onSaveSettings={handleSaveSettings}
            onSaveCapex={(payload) =>
              mutate(
                "/api/admin/finance/capex",
                { method: "POST", body: JSON.stringify(payload) },
                "CAPEX item saved."
              )
            }
            onDeleteCapex={(id) =>
              mutate(
                `/api/admin/finance/capex?id=${encodeURIComponent(id)}`,
                { method: "DELETE" },
                "CAPEX item deleted."
              )
            }
            onSaveOpex={(payload) =>
              mutate(
                "/api/admin/finance/opex",
                { method: "POST", body: JSON.stringify(payload) },
                "OPEX entry saved."
              )
            }
            onDeleteOpex={(id) =>
              mutate(
                `/api/admin/finance/opex?id=${encodeURIComponent(id)}`,
                { method: "DELETE" },
                "OPEX entry deleted."
              )
            }
          />
        )}
      </main>
    </div>
  );
}
