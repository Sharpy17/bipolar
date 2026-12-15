"use client";

import { useState } from "react";
import { getCategoryDefaults } from "@/lib/sourcing/calc";
import { CATEGORIES, Category } from "@/lib/sourcing/types";

interface Props {
  onClose: () => void;
  onCreated: () => Promise<void>;
}

export default function AddItemModal({ onClose, onCreated }: Props) {
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [category, setCategory] = useState<Category>("hoodies");
  const [sourceKind, setSourceKind] = useState<"factory" | "inspo">("factory");
  const [supplierName, setSupplierName] = useState("");
  const [priceCny, setPriceCny] = useState("");
  const [gsm, setGsm] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [trendFit, setTrendFit] = useState(4);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() && !url.trim()) return;
    setSubmitting(true);
    try {
      const defaults = getCategoryDefaults(category);
      await fetch("/api/admin/sourcing/clip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || undefined,
          url: url.trim(),
          category,
          sourceKind,
          supplierName: supplierName.trim(),
          priceCny: Number(priceCny) || 0,
          weightKg: defaults.defaultWeightKg,
          targetRetailKgs: defaults.defaultRetailKgs,
          gsm: gsm ? Number(gsm) : undefined,
          trendFit,
          notes,
          photos: photoUrl.trim()
            ? [{ url: photoUrl.trim(), kind: sourceKind === "inspo" ? "inspo" : "buyer" }]
            : [],
          capturedVia: "web",
        }),
      });
      await onCreated();
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <form
        className="modal"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <h2 style={{ fontSize: 15, letterSpacing: "0.08em", textTransform: "uppercase" }}>
            Add Sourced Item
          </h2>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="field">
          <label>Title (or vibe description)</label>
          <input
            className="input"
            required
            placeholder="e.g. Boxy 500gsm Washed Charcoal Zip Hoodie"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="field">
          <label>Source URL (1688 / Taobao / Xiaohongshu / PDD)</label>
          <input
            className="input"
            placeholder="https://detail.1688.com/..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
        </div>

        <div className="form-grid">
          <div className="field">
            <label>Category</label>
            <select
              className="select"
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Type</label>
            <select
              className="select"
              value={sourceKind}
              onChange={(e) =>
                setSourceKind(e.target.value as "factory" | "inspo")
              }
            >
              <option value="factory">Factory / Wholesale</option>
              <option value="inspo">Trend Inspo</option>
            </select>
          </div>
        </div>

        <div className="form-grid">
          <div className="field">
            <label>Price (CNY ¥)</label>
            <input
              type="number"
              className="input mono"
              placeholder="e.g. 95"
              value={priceCny}
              onChange={(e) => setPriceCny(e.target.value)}
            />
          </div>
          <div className="field">
            <label>GSM (optional)</label>
            <input
              type="number"
              className="input mono"
              placeholder="e.g. 480"
              value={gsm}
              onChange={(e) => setGsm(e.target.value)}
            />
          </div>
          <div className="field">
            <label>Your Fit (1–5)</label>
            <div className="fit-dots" style={{ paddingTop: 6 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`fit-dot ${trendFit >= n ? "on" : ""}`}
                  style={{ width: 24, height: 24, fontSize: 11 }}
                  onClick={() => setTrendFit(n)}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="field">
          <label>Supplier Name (optional)</label>
          <input
            className="input"
            placeholder="e.g. Guangzhou Heavyweight Studio"
            value={supplierName}
            onChange={(e) => setSupplierName(e.target.value)}
          />
        </div>

        <div className="field">
          <label>Photo URL (optional)</label>
          <input
            className="input"
            placeholder="https://..."
            value={photoUrl}
            onChange={(e) => setPhotoUrl(e.target.value)}
          />
        </div>

        <div className="field">
          <label>Notes</label>
          <textarea
            className="textarea"
            placeholder="Fit notes, buyer review impressions, GSM, wash..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting ? "Saving..." : "Save Item"}
          </button>
        </div>
      </form>
    </div>
  );
}
