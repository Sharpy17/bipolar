"use client";

import { useState } from "react";
import { getSupplierStats } from "@/lib/sourcing/calc";
import { SourcingItem, Supplier } from "@/lib/sourcing/types";

interface Props {
  suppliers: Supplier[];
  items: SourcingItem[];
  onRefresh: () => Promise<void>;
}

export default function SuppliersView({ suppliers, items, onRefresh }: Props) {
  const [savingId, setSavingId] = useState<string | null>(null);

  async function updateScore(
    supplier: Supplier,
    field: "communicationScore" | "accuracyScore",
    value: number
  ) {
    setSavingId(supplier.id);
    try {
      await fetch("/api/admin/sourcing/suppliers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: supplier.id, [field]: value }),
      });
      await onRefresh();
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div>
        <h2 style={{ fontSize: 13, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase" }}>
          Suppliers
        </h2>
        <p style={{ fontSize: 12, color: "var(--fg-50)", marginTop: 4 }}>
          Trust score (1–5) combines communication, accuracy, platform tenure, and real arrival defect rates.
        </p>
      </div>

      {suppliers.length === 0 ? (
        <div className="empty-state">
          No suppliers yet. Clip an item from 1688 or Taobao to create one automatically.
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Supplier</th>
                <th>Platform</th>
                <th>Items</th>
                <th>Defects</th>
                <th>Comms</th>
                <th>Accuracy</th>
                <th>Trust</th>
              </tr>
            </thead>
            <tbody>
              {suppliers.map((sup) => {
                const stats = getSupplierStats(sup, items);
                return (
                  <tr key={sup.id}>
                    <td>
                      <div style={{ fontWeight: 500 }}>{sup.name}</div>
                      {sup.notes && (
                        <div style={{ fontSize: 12, color: "var(--fg-50)", marginTop: 2 }}>
                          {sup.notes}
                        </div>
                      )}
                    </td>
                    <td>
                      <span className="pill-tag">{sup.platform}</span>
                    </td>
                    <td className="mono">{stats.itemCount}</td>
                    <td className="mono">
                      {stats.defectRatePct !== null ? (
                        <span
                          className={`pill-tag ${
                            stats.defectRatePct <= 3
                              ? "ok"
                              : stats.defectRatePct <= 8
                              ? "warn"
                              : "bad"
                          }`}
                        >
                          {stats.defectRatePct}%
                        </span>
                      ) : (
                        <span style={{ color: "var(--fg-30)" }}>—</span>
                      )}
                    </td>
                    <td>
                      <select
                        className="select mono"
                        disabled={savingId === sup.id}
                        value={sup.communicationScore}
                        onChange={(e) =>
                          updateScore(sup, "communicationScore", Number(e.target.value))
                        }
                      >
                        {[1, 2, 3, 3.5, 4, 4.5, 5].map((v) => (
                          <option key={v} value={v}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        className="select mono"
                        disabled={savingId === sup.id}
                        value={sup.accuracyScore}
                        onChange={(e) =>
                          updateScore(sup, "accuracyScore", Number(e.target.value))
                        }
                      >
                        {[1, 2, 3, 3.5, 4, 4.5, 5].map((v) => (
                          <option key={v} value={v}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <span
                        className={`pill-tag mono ${
                          stats.trust >= 4
                            ? "ok"
                            : stats.trust >= 3
                            ? "warn"
                            : "bad"
                        }`}
                      >
                        {stats.trust} / 5
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
