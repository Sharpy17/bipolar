"use client";

import { useState } from "react";
import { computeLandedCost, LandedCostBreakdown } from "@/lib/sourcing/calc";
import {
  CATEGORIES,
  Category,
  FactoryCandidate,
  ItemPhoto,
  PhotoKind,
  SAMPLE_QC_CHECKS,
  SourcingItem,
  SourcingSettings,
  STATUSES,
  Status,
} from "@/lib/sourcing/types";

export interface EnrichedItem extends SourcingItem {
  metrics: LandedCostBreakdown;
}

interface Props {
  item: EnrichedItem;
  settings: SourcingSettings;
  onClose: () => void;
  onSave: (id: string, patch: Partial<SourcingItem>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const CJK_RE = /[\u4e00-\u9fff]/;

export default function ItemDrawer({
  item,
  settings,
  onClose,
  onSave,
  onDelete,
}: Props) {
  const [draft, setDraft] = useState<SourcingItem>(item);
  const [saving, setSaving] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [newPhotoUrl, setNewPhotoUrl] = useState("");
  const [newPhotoKind, setNewPhotoKind] = useState<PhotoKind>("buyer");
  const [uploading, setUploading] = useState(false);

  // New factory candidate state
  const [candUrl, setCandUrl] = useState("");
  const [candSupplier, setCandSupplier] = useState("");
  const [candPrice, setCandPrice] = useState("");
  const [candGsm, setCandGsm] = useState("");
  const [candNotes, setCandNotes] = useState("");

  const liveMetrics = computeLandedCost(
    draft.priceCny,
    draft.weightKg,
    draft.targetRetailKgs,
    settings,
    draft.trendFit,
    item.metrics.supplierTrust
  );

  const hasAnyChinese =
    CJK_RE.test(draft.title || "") ||
    CJK_RE.test(draft.supplierName || "") ||
    CJK_RE.test(draft.materialNotes || "") ||
    CJK_RE.test(draft.sizeChartNotes || "");

  async function handleSave() {
    setSaving(true);
    try {
      await onSave(item.id, draft);
    } finally {
      setSaving(false);
    }
  }

  async function handleTranslate() {
    setTranslating(true);
    try {
      // Save current draft first, then translate via API
      await onSave(item.id, draft);
      const res = await fetch("/api/admin/sourcing/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: item.id }),
      });
      const data = await res.json();
      if (data.item) {
        setDraft(data.item);
        await onSave(item.id, data.item);
      }
    } finally {
      setTranslating(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/admin/sourcing/upload", { method: "POST", body: form });
      const data = await res.json();
      if (data.url) {
        const photo: ItemPhoto = {
          id: `ph-${Date.now()}`,
          url: data.url,
          kind: newPhotoKind,
          caption: file.name,
        };
        setDraft((prev) => ({ ...prev, photos: [...prev.photos, photo] }));
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  function addPhotoByUrl() {
    const url = newPhotoUrl.trim();
    if (!url) return;
    const photo: ItemPhoto = {
      id: `ph-${Date.now()}`,
      url,
      kind: newPhotoKind,
    };
    setDraft((prev) => ({ ...prev, photos: [...prev.photos, photo] }));
    setNewPhotoUrl("");
  }

  function addCandidate() {
    if (!candSupplier.trim() && !candUrl.trim()) return;
    const cand: FactoryCandidate = {
      id: `cand-${Date.now()}`,
      url: candUrl.trim(),
      platform: candUrl.includes("taobao") ? "taobao" : "1688",
      supplierName: candSupplier.trim() || "1688 Factory",
      priceCny: Number(candPrice) || 0,
      moq: 10,
      gsm: candGsm ? Number(candGsm) : undefined,
      notes: candNotes.trim() || undefined,
    };
    setDraft((prev) => ({ ...prev, candidates: [...prev.candidates, cand] }));
    setCandUrl("");
    setCandSupplier("");
    setCandPrice("");
    setCandGsm("");
    setCandNotes("");
  }

  function promoteCandidate(cand: FactoryCandidate) {
    setDraft((prev) => ({
      ...prev,
      sourceKind: "factory",
      platform: cand.platform,
      url: cand.url || prev.url,
      supplierName: cand.supplierName,
      priceCny: cand.priceCny || prev.priceCny,
      gsm: cand.gsm ?? prev.gsm,
      candidates: prev.candidates.map((c) => ({
        ...c,
        selected: c.id === cand.id,
      })),
    }));
  }

  const qcDoneCount = SAMPLE_QC_CHECKS.filter(
    (c) => draft.sampleQc.checks[c.id]
  ).length;
  const defectRate =
    draft.arrivalQc.receivedQty > 0
      ? Math.round(
          (draft.arrivalQc.defectiveQty / draft.arrivalQc.receivedQty) * 1000
        ) / 10
      : null;

  return (
    <div className="overlay" onClick={onClose}>
      <div className="drawer" onClick={(e) => e.stopPropagation()}>
        {/* Top bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className="pill-tag">{draft.platform}</span>
            {draft.url && (
              <a
                href={draft.url}
                target="_blank"
                rel="noreferrer"
                className="btn btn-sm btn-ghost"
              >
                Source ↗
              </a>
            )}
            <a
              href={`https://s.1688.com/selloffer/offer_search.htm?keywords=${encodeURIComponent(
                draft.titleZh || draft.title
              )}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-sm btn-ghost"
            >
              1688 Search ↗
            </a>
          </div>

          <div style={{ display: "flex", gap: 6 }}>
            {hasAnyChinese && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={handleTranslate}
                disabled={translating}
              >
                {translating ? "Translating…" : "Translate CN → EN"}
              </button>
            )}
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? "Saving…" : "Save"}
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={onClose}>
              Close
            </button>
          </div>
        </div>

        {/* Title */}
        <div>
          <input
            className="input"
            style={{
              width: "100%",
              fontSize: 16,
              fontWeight: 500,
              background: "transparent",
              border: "none",
              borderBottom: "1px solid var(--line)",
              borderRadius: 0,
              padding: "4px 0 8px",
            }}
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          />
          {draft.titleZh && (
            <div style={{ fontSize: 11, color: "var(--fg-30)", marginTop: 6 }}>
              Original CN: {draft.titleZh}
            </div>
          )}
        </div>

        {/* Status + Fit */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 16, alignItems: "end" }}>
          <div className="field">
            <label>Decision</label>
            <div className="segmented">
              {STATUSES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={draft.status === s.id ? `on-${s.id}` : ""}
                  onClick={() => setDraft({ ...draft, status: s.id as Status })}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label>Your Fit (1–5)</label>
            <div className="fit-dots" style={{ paddingBottom: 6 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`fit-dot ${draft.trendFit >= n ? "on" : ""}`}
                  style={{ width: 26, height: 26, fontSize: 12 }}
                  onClick={() => setDraft({ ...draft, trendFit: n })}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Landed Cost & Margin */}
        <div className="block">
          <div className="block-head">
            <span>Economics (China → KG)</span>
            <span className="mono" style={{ textTransform: "none", fontWeight: 400 }}>
              ¥1 = {settings.cnyToKgs} сом · ${settings.cargoUsdPerKg}/kg
            </span>
          </div>

          <div className="form-grid">
            <div className="field">
              <label>Price (CNY ¥)</label>
              <input
                type="number"
                className="input mono"
                value={draft.priceCny}
                onChange={(e) =>
                  setDraft({ ...draft, priceCny: Number(e.target.value) })
                }
              />
            </div>
            <div className="field">
              <label>Weight (kg)</label>
              <input
                type="number"
                step="0.05"
                className="input mono"
                value={draft.weightKg}
                onChange={(e) =>
                  setDraft({ ...draft, weightKg: Number(e.target.value) })
                }
              />
            </div>
            <div className="field">
              <label>Target Retail (сом)</label>
              <input
                type="number"
                step="100"
                className="input mono"
                value={draft.targetRetailKgs}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    targetRetailKgs: Number(e.target.value),
                  })
                }
              />
            </div>
          </div>

          <div className="metrics-row">
            <div className="metric-item">
              <span>Landed Cost</span>
              <strong>{liveMetrics.landedCostKgs} сом</strong>
            </div>
            <div className="metric-item">
              <span>Profit / Unit</span>
              <strong className={liveMetrics.profitKgs > 0 ? "look-margin-ok" : ""}>
                {liveMetrics.profitKgs} сом
              </strong>
            </div>
            <div className="metric-item">
              <span>Margin</span>
              <strong
                className={
                  liveMetrics.meetsMarginTarget
                    ? "look-margin-ok"
                    : "look-margin-warn"
                }
              >
                {liveMetrics.marginPct}%
              </strong>
            </div>
          </div>

          <div className="mono" style={{ fontSize: 11, color: "var(--fg-50)" }}>
            Unit {liveMetrics.unitKgs} + Cargo {liveMetrics.cargoKgs} + Agent{" "}
            {liveMetrics.agentFeeKgs} + Pack {liveMetrics.packagingKgs} сом
          </div>
        </div>

        {/* Photos */}
        <div className="block">
          <div className="block-head">
            <span>Photos</span>
            <span className="mono">{draft.photos.length}</span>
          </div>

          {draft.photos.length > 0 && (
            <div className="photo-strip">
              {draft.photos.map((ph) => (
                <div key={ph.id} className="photo-tile">
                  <a href={ph.url} target="_blank" rel="noreferrer">
                    <img src={ph.url} alt={ph.caption || draft.title} />
                  </a>
                  <div className="photo-tile-bar">
                    <select
                      className="select"
                      style={{
                        padding: "1px 3px",
                        fontSize: 10,
                        border: 0,
                        background: "transparent",
                      }}
                      value={ph.kind}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          photos: draft.photos.map((p) =>
                            p.id === ph.id
                              ? { ...p, kind: e.target.value as PhotoKind }
                              : p
                          ),
                        })
                      }
                    >
                      <option value="buyer">Buyer</option>
                      <option value="supplier">Supplier</option>
                      <option value="inspo">Inspo</option>
                      <option value="qc">QC</option>
                      <option value="size_chart">Size</option>
                    </select>
                    <button
                      type="button"
                      style={{ color: "var(--fg-50)", fontSize: 12 }}
                      onClick={() =>
                        setDraft({
                          ...draft,
                          photos: draft.photos.filter((p) => p.id !== ph.id),
                        })
                      }
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <select
              className="select"
              value={newPhotoKind}
              onChange={(e) => setNewPhotoKind(e.target.value as PhotoKind)}
            >
              <option value="buyer">Buyer</option>
              <option value="supplier">Supplier</option>
              <option value="inspo">Inspo</option>
              <option value="qc">QC</option>
              <option value="size_chart">Size chart</option>
            </select>
            <input
              className="input"
              style={{ flex: 1, minWidth: 150 }}
              placeholder="Paste image URL…"
              value={newPhotoUrl}
              onChange={(e) => setNewPhotoUrl(e.target.value)}
            />
            <button type="button" className="btn btn-sm" onClick={addPhotoByUrl}>
              Add
            </button>
            <label className="btn btn-sm" style={{ cursor: "pointer" }}>
              {uploading ? "Uploading…" : "Upload"}
              <input
                type="file"
                accept="image/*"
                style={{ display: "none" }}
                onChange={handleFileUpload}
              />
            </label>
          </div>
        </div>

        {/* Details & Specs */}
        <div className="block">
          <div className="block-head">
            <span>Details & Specs</span>
          </div>

          <div className="form-grid">
            <div className="field">
              <label>Category</label>
              <select
                className="select"
                value={draft.category}
                onChange={(e) =>
                  setDraft({ ...draft, category: e.target.value as Category })
                }
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Supplier</label>
              <input
                className="input"
                value={draft.supplierName}
                onChange={(e) =>
                  setDraft({ ...draft, supplierName: e.target.value })
                }
              />
            </div>
            <div className="field">
              <label>GSM</label>
              <input
                type="number"
                className="input mono"
                value={draft.gsm ?? ""}
                placeholder="480"
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    gsm: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
              />
            </div>
            <div className="field">
              <label>Cotton %</label>
              <input
                type="number"
                className="input mono"
                value={draft.cottonPct ?? ""}
                placeholder="100"
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    cottonPct: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
              />
            </div>
          </div>

          <div className="field">
            <label>Material & Fabric</label>
            <textarea
              className="textarea"
              value={draft.materialNotes}
              onChange={(e) =>
                setDraft({ ...draft, materialNotes: e.target.value })
              }
            />
          </div>

          <div className="field">
            <label>Real Size Chart (cm)</label>
            <textarea
              className="textarea"
              placeholder="e.g. L: chest 130cm, length 69cm"
              value={draft.sizeChartNotes}
              onChange={(e) =>
                setDraft({ ...draft, sizeChartNotes: e.target.value })
              }
            />
          </div>

          <div className="field">
            <label>Notes</label>
            <textarea
              className="textarea"
              value={draft.notes}
              onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
            />
          </div>
        </div>

        {/* Collapsible: Factory Candidates */}
        <details className="collapsible">
          <summary>
            <span>Alternative Factories ({draft.candidates.length})</span>
            <span>+</span>
          </summary>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {draft.candidates.map((c) => {
              const cMetrics = computeLandedCost(
                c.priceCny,
                draft.weightKg,
                draft.targetRetailKgs,
                settings,
                draft.trendFit,
                3
              );
              return (
                <div
                  key={c.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                    padding: "10px 12px",
                    border: `1px solid ${c.selected ? "var(--ok)" : "var(--line)"}`,
                    borderRadius: 4,
                    background: "var(--surface)",
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>
                      {c.supplierName}
                    </div>
                    <div className="mono" style={{ fontSize: 11, color: "var(--fg-50)" }}>
                      ¥{c.priceCny} → {cMetrics.landedCostKgs} сом · {cMetrics.marginPct}%
                      {c.gsm ? ` · ${c.gsm}gsm` : ""}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => promoteCandidate(c)}
                    >
                      Use
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          candidates: draft.candidates.filter((x) => x.id !== c.id),
                        })
                      }
                    >
                      ×
                    </button>
                  </div>
                </div>
              );
            })}

            <div className="form-grid">
              <input
                className="input"
                placeholder="Factory name"
                value={candSupplier}
                onChange={(e) => setCandSupplier(e.target.value)}
              />
              <input
                className="input"
                placeholder="1688 URL"
                value={candUrl}
                onChange={(e) => setCandUrl(e.target.value)}
              />
              <input
                type="number"
                className="input mono"
                placeholder="Price ¥"
                value={candPrice}
                onChange={(e) => setCandPrice(e.target.value)}
              />
              <input
                type="number"
                className="input mono"
                placeholder="GSM"
                value={candGsm}
                onChange={(e) => setCandGsm(e.target.value)}
              />
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                className="input"
                style={{ flex: 1 }}
                placeholder="Notes"
                value={candNotes}
                onChange={(e) => setCandNotes(e.target.value)}
              />
              <button type="button" className="btn btn-sm" onClick={addCandidate}>
                Add factory
              </button>
            </div>
          </div>
        </details>

        {/* Collapsible: Quality Checklists */}
        <details className="collapsible">
          <summary>
            <span>
              Quality Check ({qcDoneCount}/{SAMPLE_QC_CHECKS.length}
              {defectRate !== null ? ` · ${defectRate}% defects` : ""})
            </span>
            <span>+</span>
          </summary>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              {SAMPLE_QC_CHECKS.map((chk) => (
                <label key={chk.id} className="qc-row">
                  <input
                    type="checkbox"
                    checked={!!draft.sampleQc.checks[chk.id]}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        sampleQc: {
                          ...draft.sampleQc,
                          checks: {
                            ...draft.sampleQc.checks,
                            [chk.id]: e.target.checked,
                          },
                        },
                      })
                    }
                  />
                  <span>{chk.label}</span>
                </label>
              ))}
            </div>

            <div className="form-grid">
              <div className="field">
                <label>Ordered Qty</label>
                <input
                  type="number"
                  className="input mono"
                  value={draft.arrivalQc.orderedQty}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      arrivalQc: {
                        ...draft.arrivalQc,
                        orderedQty: Number(e.target.value),
                      },
                    })
                  }
                />
              </div>
              <div className="field">
                <label>Received Qty</label>
                <input
                  type="number"
                  className="input mono"
                  value={draft.arrivalQc.receivedQty}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      arrivalQc: {
                        ...draft.arrivalQc,
                        receivedQty: Number(e.target.value),
                      },
                    })
                  }
                />
              </div>
              <div className="field">
                <label>Defective Qty</label>
                <input
                  type="number"
                  className="input mono"
                  value={draft.arrivalQc.defectiveQty}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      arrivalQc: {
                        ...draft.arrivalQc,
                        defectiveQty: Number(e.target.value),
                      },
                    })
                  }
                />
              </div>
            </div>
          </div>
        </details>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            paddingTop: 16,
            borderTop: "1px solid var(--line)",
          }}
        >
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onDelete(item.id)}
          >
            Delete
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>
    </div>
  );
}
