"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CATEGORIES,
  Category,
  SourcingItem,
  SourcingSettings,
  Status,
  Supplier,
} from "@/lib/sourcing/types";
import AddItemModal from "./AddItemModal";
import ItemDrawer, { EnrichedItem } from "./ItemDrawer";
import SettingsView from "./SettingsView";
import SuppliersView from "./SuppliersView";

type Tab = "catalog" | "compare" | "suppliers" | "settings";
type SortKey = "score" | "taste" | "margin" | "landed" | "newest";

function pickPrimaryPhoto(item: EnrichedItem) {
  return (
    item.photos.find((p) => p.kind === "buyer") ||
    item.photos.find((p) => p.kind === "inspo") ||
    item.photos[0]
  );
}

export default function SourcingWorkbench() {
  const [items, setItems] = useState<EnrichedItem[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [settings, setSettings] = useState<SourcingSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const [tab, setTab] = useState<Tab>("catalog");
  const [statusFilter, setStatusFilter] = useState<Status | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState<Category | "all">("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("newest");

  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const loadAll = useCallback(async () => {
    const res = await fetch("/api/admin/sourcing/items", { cache: "no-store" });
    const data = await res.json();
    setItems(data.items || []);
    setSuppliers(data.suppliers || []);
    setSettings(data.settings || null);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const activeItem = useMemo(
    () => items.find((i) => i.id === activeItemId) || null,
    [items, activeItemId]
  );

  const hasDemoItems = useMemo(() => items.some((i) => i.isDemo), [items]);

  const counts = useMemo(() => {
    let pending = 0;
    let accepted = 0;
    let rejected = 0;
    for (const i of items) {
      if (i.status === "accepted") accepted++;
      else if (i.status === "rejected") rejected++;
      else pending++;
    }
    return { all: items.length, pending, accepted, rejected };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (q) {
        const hay = [
          item.title,
          item.titleZh,
          item.supplierName,
          item.notes,
          item.materialNotes,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "score") return b.metrics.dealScore - a.metrics.dealScore;
      if (sortBy === "taste") return b.trendFit - a.trendFit;
      if (sortBy === "margin") return b.metrics.marginPct - a.metrics.marginPct;
      if (sortBy === "landed") return a.metrics.landedCostKgs - b.metrics.landedCostKgs;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [items, statusFilter, categoryFilter, search, sortBy]);

  const compareItems = useMemo(
    () => items.filter((i) => compareIds.includes(i.id)),
    [items, compareIds]
  );

  function toggleCompare(id: string) {
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= 4
        ? [...prev.slice(1), id]
        : [...prev, id]
    );
  }

  async function patchItem(id: string, patch: Partial<SourcingItem>) {
    await fetch(`/api/admin/sourcing/items/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    await loadAll();
  }

  async function toggleStatus(item: EnrichedItem, target: "accepted" | "rejected") {
    const next: Status = item.status === target ? "pending" : target;
    await patchItem(item.id, { status: next });
  }

  async function deleteItem(id: string) {
    await fetch(`/api/admin/sourcing/items/${id}`, { method: "DELETE" });
    setActiveItemId(null);
    setCompareIds((prev) => prev.filter((x) => x !== id));
    await loadAll();
  }

  const [publishing, setPublishing] = useState(false);
  const [publishMsg, setPublishMsg] = useState<string | null>(null);

  async function publishToStore() {
    setPublishing(true);
    setPublishMsg(null);
    try {
      const res = await fetch("/api/admin/sourcing/publish", { method: "POST" });
      const data = await res.json();
      const count = /(\d+) accepted item/.exec(data.log ?? "")?.[1];
      setPublishMsg(
        data.ok
          ? `Published ${count ?? "accepted"} item(s) to the store.`
          : `Publish failed: ${String(data.log ?? data.error ?? "").slice(-300)}`
      );
    } catch (e) {
      setPublishMsg(`Publish failed: ${(e as Error).message}`);
    } finally {
      setPublishing(false);
    }
  }

  async function clearDemo() {
    await fetch("/api/admin/sourcing/items?demo=true", { method: "DELETE" });
    await loadAll();
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">Sourcing</span>
        </div>

        <nav className="nav-links">
          <button
            className={`nav-link ${tab === "catalog" ? "active" : ""}`}
            onClick={() => setTab("catalog")}
          >
            Catalog <span className="nav-count">{items.length}</span>
          </button>
          <button
            className={`nav-link ${tab === "compare" ? "active" : ""}`}
            onClick={() => setTab("compare")}
          >
            Compare
            {compareIds.length > 0 && (
              <span className="nav-count">{compareIds.length}</span>
            )}
          </button>
          <button
            className={`nav-link ${tab === "suppliers" ? "active" : ""}`}
            onClick={() => setTab("suppliers")}
          >
            Suppliers
          </button>
          <button
            className={`nav-link ${tab === "settings" ? "active" : ""}`}
            onClick={() => setTab("settings")}
          >
            Settings
          </button>
        </nav>

        <div style={{ display: "flex", gap: 8 }}>
          <button
            className="btn btn-sm"
            onClick={publishToStore}
            disabled={publishing}
            title="Copy accepted items (photos, sizes, retail price) to the storefront"
          >
            {publishing ? "Publishing…" : "Publish to store"}
          </button>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => setShowAddModal(true)}
          >
            + Add
          </button>
        </div>
      </header>

      <main className="main-wrap">
        {publishMsg && (
          <div className="notice-strip">
            <span>{publishMsg}</span>
            <button className="btn btn-sm" onClick={() => setPublishMsg(null)}>
              Dismiss
            </button>
          </div>
        )}

        {hasDemoItems && (
          <div className="notice-strip">
            <span>Sample pieces loaded for preview.</span>
            <button className="btn btn-sm" onClick={clearDemo}>
              Clear samples
            </button>
          </div>
        )}

        {loading ? (
          <div className="empty-state">Loading…</div>
        ) : tab === "catalog" ? (
          <>
            <div className="toolbar">
              <div className="status-tabs">
                {(
                  [
                    ["all", "All", counts.all],
                    ["pending", "Pending", counts.pending],
                    ["accepted", "Accepted", counts.accepted],
                    ["rejected", "Rejected", counts.rejected],
                  ] as const
                ).map(([id, label, count]) => (
                  <button
                    key={id}
                    className={`status-tab ${statusFilter === id ? "active" : ""}`}
                    onClick={() => setStatusFilter(id)}
                  >
                    {label} <span className="nav-count">{count}</span>
                  </button>
                ))}
              </div>

              <div className="toolbar-controls">
                <input
                  className="input"
                  style={{ width: 190 }}
                  placeholder="Search…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <select
                  className="select"
                  value={categoryFilter}
                  onChange={(e) =>
                    setCategoryFilter(e.target.value as Category | "all")
                  }
                >
                  <option value="all">All categories</option>
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <select
                  className="select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortKey)}
                >
                  <option value="newest">Newest</option>
                  <option value="score">Best deal</option>
                  <option value="taste">Fit 5→1</option>
                  <option value="margin">Highest margin</option>
                  <option value="landed">Lowest landed</option>
                </select>
              </div>
            </div>

            {filteredItems.length === 0 ? (
              <div className="empty-state">
                Nothing here yet. Clip items from Chrome, forward links to your Telegram bot, or click + Add.
              </div>
            ) : (
              <div className="lookbook-grid">
                {filteredItems.map((item) => {
                  const photo = pickPrimaryPhoto(item);
                  const inCompare = compareIds.includes(item.id);
                  return (
                    <article
                      key={item.id}
                      className={`look-card ${inCompare ? "in-compare" : ""} ${
                        item.status === "rejected" ? "is-rejected" : ""
                      }`}
                    >
                      <div
                        className="look-media"
                        onClick={() => setActiveItemId(item.id)}
                      >
                        {photo ? (
                          <img src={photo.url} alt={item.title} />
                        ) : (
                          <div className="look-media-empty">No photo</div>
                        )}

                        {item.status !== "pending" && (
                          <span className={`look-status-tag ${item.status}`}>
                            {item.status}
                          </span>
                        )}

                        <button
                          type="button"
                          className={`look-compare-btn ${inCompare ? "active" : ""}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleCompare(item.id);
                          }}
                        >
                          {inCompare ? "Comparing" : "Compare"}
                        </button>
                      </div>

                      <div className="look-info">
                        <div
                          className="look-title"
                          onClick={() => setActiveItemId(item.id)}
                        >
                          {item.title}
                        </div>

                        <div className="look-sub mono">
                          <span>
                            {item.priceCny > 0
                              ? `¥${item.priceCny} → ${item.metrics.landedCostKgs} сом`
                              : "No price set"}
                          </span>
                          <span
                            className={
                              item.priceCny === 0
                                ? ""
                                : item.metrics.meetsMarginTarget
                                ? "look-margin-ok"
                                : "look-margin-warn"
                            }
                          >
                            {item.priceCny > 0 ? `${item.metrics.marginPct}%` : item.platform}
                          </span>
                        </div>

                        <div className="look-actions">
                          <div className="decision-group">
                            <button
                              type="button"
                              className={`decision-btn accept ${
                                item.status === "accepted" ? "on" : ""
                              }`}
                              onClick={() => toggleStatus(item, "accepted")}
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              className={`decision-btn reject ${
                                item.status === "rejected" ? "on" : ""
                              }`}
                              onClick={() => toggleStatus(item, "rejected")}
                            >
                              Reject
                            </button>
                          </div>

                          <div className="fit-dots" title="Your fit rating (1–5)">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <button
                                key={n}
                                type="button"
                                className={`fit-dot ${item.trendFit >= n ? "on" : ""}`}
                                onClick={() => patchItem(item.id, { trendFit: n })}
                              >
                                {n}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        ) : tab === "compare" ? (
          compareItems.length === 0 ? (
            <div className="empty-state">
              Hover any piece in the Catalog and click <strong>Compare</strong> to evaluate 2–4 options side-by-side.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 12, color: "var(--fg-50)" }}>
                  Comparing {compareItems.length} pieces
                </span>
                <button className="btn btn-sm" onClick={() => setCompareIds([])}>
                  Clear
                </button>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th style={{ width: 150 }}>Metric</th>
                      {compareItems.map((item) => {
                        const photo = pickPrimaryPhoto(item);
                        return (
                          <th key={item.id} style={{ textTransform: "none", letterSpacing: 0 }}>
                            {photo && (
                              <img
                                src={photo.url}
                                alt={item.title}
                                className="compare-img"
                              />
                            )}
                            <div
                              style={{ fontSize: 14, color: "var(--fg)", cursor: "pointer" }}
                              onClick={() => setActiveItemId(item.id)}
                            >
                              {item.title}
                            </div>
                            <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                              <button
                                className={`decision-btn accept ${
                                  item.status === "accepted" ? "on" : ""
                                }`}
                                onClick={() => toggleStatus(item, "accepted")}
                              >
                                Accept
                              </button>
                              <button
                                className="btn btn-sm btn-ghost"
                                onClick={() => toggleCompare(item.id)}
                              >
                                Remove
                              </button>
                            </div>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={{ color: "var(--fg-50)" }}>Status</td>
                      {compareItems.map((i) => (
                        <td key={i.id}>
                          <span
                            className={`pill-tag ${
                              i.status === "accepted"
                                ? "ok"
                                : i.status === "rejected"
                                ? "bad"
                                : ""
                            }`}
                          >
                            {i.status}
                          </span>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td style={{ color: "var(--fg-50)" }}>Your Fit</td>
                      {compareItems.map((i) => (
                        <td key={i.id} className="mono">{i.trendFit} / 5</td>
                      ))}
                    </tr>
                    <tr>
                      <td style={{ color: "var(--fg-50)" }}>Unit (CNY)</td>
                      {compareItems.map((i) => (
                        <td key={i.id} className="mono">¥{i.priceCny}</td>
                      ))}
                    </tr>
                    <tr>
                      <td style={{ color: "var(--fg-50)" }}>Landed (KG)</td>
                      {compareItems.map((i) => (
                        <td key={i.id} className="mono">{i.metrics.landedCostKgs} сом</td>
                      ))}
                    </tr>
                    <tr>
                      <td style={{ color: "var(--fg-50)" }}>Retail / Margin</td>
                      {compareItems.map((i) => (
                        <td key={i.id} className="mono">
                          {i.targetRetailKgs} сом ·{" "}
                          <span
                            className={
                              i.metrics.meetsMarginTarget
                                ? "look-margin-ok"
                                : "look-margin-warn"
                            }
                          >
                            {i.metrics.marginPct}%
                          </span>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td style={{ color: "var(--fg-50)" }}>Fabric</td>
                      {compareItems.map((i) => (
                        <td key={i.id} className="mono">
                          {i.gsm ? `${i.gsm}gsm` : "—"}
                          {i.cottonPct ? ` · ${i.cottonPct}% cotton` : ""}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td style={{ color: "var(--fg-50)" }}>Supplier</td>
                      {compareItems.map((i) => (
                        <td key={i.id}>
                          <div>{i.supplierName || "—"}</div>
                          <div className="mono" style={{ fontSize: 11, color: "var(--fg-50)" }}>
                            Trust {i.metrics.supplierTrust}/5
                          </div>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td style={{ color: "var(--fg-50)" }}>Size chart</td>
                      {compareItems.map((i) => (
                        <td key={i.id} style={{ fontSize: 12, color: "var(--fg-75)" }}>
                          {i.sizeChartNotes || "—"}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )
        ) : tab === "suppliers" ? (
          <SuppliersView
            suppliers={suppliers}
            items={items}
            onRefresh={loadAll}
          />
        ) : (
          settings && (
            <SettingsView
              settings={settings}
              onSaved={(next) => {
                setSettings(next);
                loadAll();
              }}
              onRefresh={loadAll}
            />
          )
        )}
      </main>

      {activeItem && settings && (
        <ItemDrawer
          item={activeItem}
          settings={settings}
          onClose={() => setActiveItemId(null)}
          onSave={async (id, patch) => {
            await patchItem(id, patch);
          }}
          onDelete={deleteItem}
        />
      )}

      {showAddModal && (
        <AddItemModal
          onClose={() => setShowAddModal(false)}
          onCreated={loadAll}
        />
      )}
    </div>
  );
}
