"use client";

import { useState } from "react";
import { SourcingSettings } from "@/lib/sourcing/types";

interface Props {
  settings: SourcingSettings;
  onSaved: (s: SourcingSettings) => void;
  onRefresh: () => Promise<void>;
}

export default function SettingsView({ settings, onSaved, onRefresh }: Props) {
  const [draft, setDraft] = useState<SourcingSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);
  const [translatingAll, setTranslatingAll] = useState(false);
  const [translateResult, setTranslateResult] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(false);
    try {
      const res = await fetch("/api/admin/sourcing/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (data.settings) {
        onSaved(data.settings);
        setSavedMsg(true);
      }
    } finally {
      setSaving(false);
    }
  }

  async function translateAll() {
    setTranslatingAll(true);
    setTranslateResult(null);
    try {
      const res = await fetch("/api/admin/sourcing/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ all: true }),
      });
      const data = await res.json();
      setTranslateResult(
        data.translatedCount > 0
          ? `Translated ${data.translatedCount} entries to English.`
          : "Everything is already in English."
      );
      await onRefresh();
    } finally {
      setTranslatingAll(false);
    }
  }

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
        gap: 24,
      }}
    >
      <form className="section-card" onSubmit={handleSave}>
        <div className="block-head">
          <span>Landed-Cost Rates (China → KG)</span>
          {savedMsg && <span className="pill-tag ok">Saved</span>}
        </div>

        <div className="form-grid">
          <div className="field">
            <label>CNY → KGS</label>
            <input
              type="number"
              step="0.05"
              className="input mono"
              value={draft.cnyToKgs}
              onChange={(e) =>
                setDraft({ ...draft, cnyToKgs: Number(e.target.value) })
              }
            />
          </div>
          <div className="field">
            <label>USD → KGS</label>
            <input
              type="number"
              step="0.1"
              className="input mono"
              value={draft.usdToKgs}
              onChange={(e) =>
                setDraft({ ...draft, usdToKgs: Number(e.target.value) })
              }
            />
          </div>
          <div className="field">
            <label>Cargo (USD / kg)</label>
            <input
              type="number"
              step="0.1"
              className="input mono"
              value={draft.cargoUsdPerKg}
              onChange={(e) =>
                setDraft({ ...draft, cargoUsdPerKg: Number(e.target.value) })
              }
            />
          </div>
          <div className="field">
            <label>Agent Fee (%)</label>
            <input
              type="number"
              step="0.5"
              className="input mono"
              value={draft.agentFeePct}
              onChange={(e) =>
                setDraft({ ...draft, agentFeePct: Number(e.target.value) })
              }
            />
          </div>
          <div className="field">
            <label>Customs (%)</label>
            <input
              type="number"
              step="0.5"
              className="input mono"
              value={draft.customsPct}
              onChange={(e) =>
                setDraft({ ...draft, customsPct: Number(e.target.value) })
              }
            />
          </div>
          <div className="field">
            <label>Packaging (сом)</label>
            <input
              type="number"
              step="5"
              className="input mono"
              value={draft.packagingKgs}
              onChange={(e) =>
                setDraft({ ...draft, packagingKgs: Number(e.target.value) })
              }
            />
          </div>
          <div className="field">
            <label>Min Margin (%)</label>
            <input
              type="number"
              step="1"
              className="input mono"
              value={draft.minMarginPct}
              onChange={(e) =>
                setDraft({ ...draft, minMarginPct: Number(e.target.value) })
              }
            />
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving…" : "Update Rates"}
          </button>
        </div>
      </form>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="section-card">
          <div className="block-head">
            <span>Translation & Data</span>
          </div>
          <p style={{ fontSize: 12, color: "var(--fg-50)" }}>
            Chinese product names, supplier names, and fabric specs translate automatically when clipped. Run this to clean up any older items.
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={translateAll}
              disabled={translatingAll}
            >
              {translatingAll ? "Translating…" : "Translate All Chinese → EN"}
            </button>
            <a
              href="/api/admin/sourcing/export"
              download="koloko-sourcing-export.json"
              className="btn btn-sm"
            >
              Export JSON for KOLOKO
            </a>
          </div>
          {translateResult && (
            <div style={{ fontSize: 12, color: "var(--ok)" }}>
              {translateResult}
            </div>
          )}
        </div>

        <div className="section-card">
          <div className="block-head">
            <span>Capture Tools</span>
          </div>
          <div className="code-block">
            Chrome Extension: chrome://extensions → Load unpacked → extension/{"\n"}
            Telegram Bot:     npm run bot  (links, photos, /price, /calc, /attach)
          </div>
        </div>
      </div>
    </div>
  );
}
