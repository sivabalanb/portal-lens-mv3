<div align="center">

# Portal Lens (MV3 Starter)

**A zero-build Manifest V3 Chrome extension starter for fixing third-party websites that hide currency conversions, per-night math, or offer exclusions.**

![Manifest V3](https://img.shields.io/badge/Manifest-V3-0284c7?style=flat-square)
![Zero Build](https://img.shields.io/badge/Build-Zero%20Build%20(Vanilla%20JS)-10b981?style=flat-square)
![Privacy](https://img.shields.io/badge/Privacy-Local%20Only-0f172a?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-64748b?style=flat-square)

[Quick Start](#30-second-local-setup) · [In-Page Overlay](#before-vs-after) · [Real-World Presets](#real-world-inspiration-what-worked--honest-caveats) · [Adapt in 3 Min](#adapt-it-to-your-own-portal-in-3-minutes)

</div>

---

## Why This Exists

Third-party booking and shopping portals routinely display total stay prices in foreign currencies, bury per-night unit costs, or scatter offer exclusions across fine print. Instead of building a full web app or backend scraper to compare listings, you can inject a ~150-line vanilla JavaScript overlay directly into the page you are already looking at.

This repository generalizes three real-world personal Chrome extensions into one modular, zero-build starter. Load it unpacked in 30 seconds, test it on a local mock page, and adapt it to any site by swapping a JSON rule config—without touching `src/content.js`.

---

## Before vs. After

```text
Before (Raw Portal Listing):
Grand Bay Hotel · $520 total (5 nights) · Standard Rate

After (With Portal Lens MV3):
Grand Bay Hotel · $520 total · [₹45,240 INR] [₹9,048/night] [Net 12% Yield] [⚠ Monthly Cap: ₹1.2L left]
```

```text
Injected Sticky #portal-lens-toolbar:
Portal Lens · Currency & Per-Night · 1 = 84.5 INR (+3.5%)
[Hide Excluded: OFF] [Tag: All ▾] [Max ₹/night: _____]   Local-only · Zero network calls
```

<details>
<summary>See how a single rule looks (JSON)</summary>

```json
{
  "id": "multiplier-5x",
  "label": "5X Multiplier",
  "pattern": "\\b(partner chain|featured collection|preferred tier)\\b",
  "flags": "i",
  "tone": "info",
  "exclude": false
}
```

</details>

---

## How It Works

```mermaid
flowchart LR
    A[Portal Page DOM] --> B[Debounced MutationObserver]
    C[chrome.storage.local Preset JSON] --> B
    B --> D[Currency & Per-Night Math]
    B --> E[Keyword / Regex Pill Badges]
    B --> F[Sticky Quick-Filter & Form Helpers]
```

- **Resilient DOM stamping:** Marks processed nodes with `data-portal-lens-injected` so infinite scroll and SPA re-renders never duplicate badges.
- **Declarative presets:** Currency math, unit division, return/cap warnings, regex pills, and state-first form helpers are all configured via JSON.

---

## Real-World Inspiration, What Worked & Honest Caveats

| Workflow & Preset | What Worked | Honest Caveats | `manifest.json` Pattern |
| :--- | :--- | :--- | :--- |
| **Hopper-style booking portals**<br>`examples/hopper-currency-per-night.json` | Live INR currency conversion + per-night hotel math + inline filters | Manual FX/markup in popup; DOM classes shift on site updates | `"https://*.hopper.com/*"` |
| **SmartBuy-style deal & rewards portals**<br>`examples/smartbuy-deal-finder.json` | Effective net yield, monthly accelerated-points cap warnings, and fine-print exclusion pills | Manual cap/rate inputs (zero external API calls) | `"https://offers.reward360.in/v2/hotel/*"` |
| **Thai Airways (Royal Orchid Plus) & redemption forms**<br>`examples/thai-rop-form-helper.json` | State-safe auto-fill for repetitive passenger/search fields | Replace dummy placeholders in `examples/` before use; controlled inputs may need selector tweaks | `"https://www.thaiairways.com/*"` |

> [!NOTE]
> Generic demo presets (`examples/portal-currency-and-per-night.json`, `examples/deal-finder-and-cap-tags.json`, and `examples/booking-form-helper.json`) are also included for testing locally against `examples/demo-portal.html`.

---

## 30-Second Local Setup

1. Clone or download this repository.
2. Open `chrome://extensions` in Chrome and enable **Developer mode** (top right).
3. Click **Load unpacked** and select the `portal-lens-mv3` folder.

**Test locally without logging into any live site:**
1. In `chrome://extensions`, open **Details** on **Portal Lens (MV3 Starter)** and toggle on **Allow access to file URLs**.
2. Open `examples/demo-portal.html` in Chrome.
3. Click **Load More Results** at the bottom of the page to verify that the debounced `MutationObserver` stamps new cards without duplicating badges.

---

## Adapt It to Your Own Portal in 3 Minutes

| Step | Action | File |
| :--- | :--- | :--- |
| **1. Inspect** | Right-click one listing card in Chrome → **Inspect** → **Copy outerHTML** | Browser DevTools |
| **2. Scope** | Replace `https://*.example-travel-portal.com/*` with your target domain and reload the extension | `manifest.json` |
| **3. Generate** | Paste the card HTML into the prompt in [`PROMPTS.md`](PROMPTS.md), then paste the output into **Import JSON** in the popup | `PROMPTS.md` |

---

## Privacy & Zero-Backend Guarantee

- **Local-only execution:** All price math, regex matching, and DOM filtering run locally in your browser tab.
- **Minimal permissions:** `manifest.json` requests only `["storage"]` (`chrome.storage.local`) to save your FX rate, toggles, and active JSON preset.
- **Zero external calls:** No analytics, no telemetry, no remote API fetches, and no backend server.

---

<div align="center">
  <sub>MIT License · Built as a zero-build starter for personal browser overlays</sub>
</div>
