(() => {
  "use strict";

  const PRESET_PATHS = {
    "portal-currency-and-per-night": "examples/portal-currency-and-per-night.json",
    "hopper-currency-per-night": "examples/hopper-currency-per-night.json",
    "smartbuy-deal-finder": "examples/smartbuy-deal-finder.json",
    "thai-rop-form-helper": "examples/thai-rop-form-helper.json",
    "deal-finder-and-cap-tags": "examples/deal-finder-and-cap-tags.json",
    "booking-form-helper": "examples/booking-form-helper.json"
  };

  const $ = (id) => document.getElementById(id);
  let currentConfig = null;

  function setStatus(msg, isError = false) {
    const el = $("statusMsg");
    el.textContent = msg;
    el.className = isError ? "status error" : "status";
  }

  async function loadPresetFile(presetId) {
    const path = PRESET_PATHS[presetId];
    if (!path) return null;
    const res = await fetch(chrome.runtime.getURL(path));
    if (!res.ok) throw new Error(`Could not load preset ${presetId}`);
    return res.json();
  }

  function populateForm(cfg) {
    currentConfig = cfg;
    $("enabledToggle").checked = cfg.enabled !== false;
    $("presetSelect").value = PRESET_PATHS[cfg.presetId] ? cfg.presetId : "custom";
    $("fxRate").value = cfg.currency?.fxRate ?? 84.5;
    $("markupPct").value = cfg.currency?.markupPct ?? 3.5;
    $("returnPct").value = cfg.savings?.returnPct ?? 12.0;
    $("monthlyCap").value = cfg.savings?.monthlyCap ?? 50000;
    $("showUnitMath").checked = cfg.unitMath?.enabled !== false;
    $("showSavings").checked = cfg.savings?.enabled !== false;
    $("hideExcluded").checked = cfg.filters?.hideExcluded === true;
    $("jsonBox").value = JSON.stringify(cfg, null, 2);
  }

  async function init() {
    const stored = await chrome.storage.local.get(["activeConfig"]);
    let cfg = stored.activeConfig;
    if (!cfg) {
      cfg = await loadPresetFile("portal-currency-and-per-night");
      await chrome.storage.local.set({ activeConfig: cfg });
    }
    populateForm(cfg);

    $("presetSelect").addEventListener("change", async (e) => {
      const id = e.target.value;
      if (id === "custom") return;
      try {
        const preset = await loadPresetFile(id);
        await chrome.storage.local.set({ activeConfig: preset });
        populateForm(preset);
        setStatus(`Loaded preset: ${preset.presetName}`);
      } catch (err) {
        setStatus(err.message, true);
      }
    });

    $("saveBtn").addEventListener("click", async () => {
      const updated = structuredClone(currentConfig || {});
      updated.enabled = $("enabledToggle").checked;
      updated.currency = {
        ...(updated.currency || {}),
        fxRate: parseFloat($("fxRate").value) || 1,
        markupPct: parseFloat($("markupPct").value) || 0
      };
      updated.unitMath = {
        ...(updated.unitMath || {}),
        enabled: $("showUnitMath").checked
      };
      updated.savings = {
        ...(updated.savings || {}),
        enabled: $("showSavings").checked,
        returnPct: parseFloat($("returnPct").value) || 0,
        monthlyCap: parseInt($("monthlyCap").value, 10) || 0
      };
      updated.filters = {
        ...(updated.filters || {}),
        hideExcluded: $("hideExcluded").checked
      };

      await chrome.storage.local.set({ activeConfig: updated });
      populateForm(updated);
      setStatus("Saved locally to chrome.storage.local");
    });

    $("importBtn").addEventListener("click", async () => {
      try {
        const parsed = JSON.parse($("jsonBox").value);
        if (!parsed || typeof parsed !== "object" || !parsed.cardSelector) {
          throw new Error("JSON must include at least a 'cardSelector' field.");
        }
        parsed.presetId = parsed.presetId || "custom";
        await chrome.storage.local.set({ activeConfig: parsed });
        populateForm(parsed);
        setStatus("Imported custom JSON config");
      } catch (err) {
        setStatus(`Invalid JSON: ${err.message}`, true);
      }
    });

    $("exportBtn").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(currentConfig, null, 2)], {
        type: "application/json"
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${currentConfig?.presetId || "portal-lens-config"}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatus("Exported JSON config");
    });
  }

  init();
})();
