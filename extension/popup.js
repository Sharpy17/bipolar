const $ = (id) => document.getElementById(id);

let currentUrl = "";

function setStatus(text, type) {
  const el = $("statusMsg");
  el.textContent = text;
  el.className = `status ${type}`;
}

async function init() {
  const stored = await chrome.storage.local.get(["botUrl"]);
  const baseUrl = (stored.botUrl || "http://localhost:3002").replace(/\/$/, "");
  $("botUrl").value = baseUrl;

  $("toggleConfig").addEventListener("click", () => {
    $("configBox").classList.toggle("hidden");
  });

  $("saveConfig").addEventListener("click", async () => {
    await chrome.storage.local.set({
      botUrl: $("botUrl").value.trim().replace(/\/$/, ""),
    });
    $("configBox").classList.add("hidden");
    setStatus("Saved.", "ok");
  });

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  currentUrl = tab?.url || "";
  $("urlPreview").textContent = currentUrl || "No active web page";

  $("sendBtn").addEventListener("click", async () => {
    if (!currentUrl || !/^https?:/i.test(currentUrl)) {
      setStatus("Open a product page first.", "err");
      return;
    }

    const botUrl = ($("botUrl").value || "http://localhost:3002")
      .trim()
      .replace(/\/$/, "");

    $("sendBtn").disabled = true;
    $("sendBtn").textContent = "Sending…";

    try {
      const res = await fetch(`${botUrl}/ingest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: currentUrl,
          priceCny: Number($("priceCny").value) || undefined,
          notes: $("notes").value.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");

      const item = data.item;
      const m = item?.metrics;
      setStatus(
        item?.priceCny > 0
          ? `Sent! ¥${item.priceCny} → ${m.landedCostKgs} сом (${m.marginPct}%)`
          : `Sent to bot! Reply with price in Telegram if needed.`,
        "ok"
      );
      $("sendBtn").textContent = "Sent ✓";
    } catch (err) {
      setStatus(
        `Bot unreachable at ${botUrl}. Is "npm run bot" running? (${err.message})`,
        "err"
      );
      $("sendBtn").disabled = false;
      $("sendBtn").textContent = "Send Link to Bot";
    }
  });
}

init();
