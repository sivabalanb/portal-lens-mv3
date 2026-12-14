# Portal Lens (MV3 Starter)

A zero-build Manifest V3 Chrome extension starter for fixing third-party websites that hide currency conversions, per-night math, or offer exclusions.

## What This Is & Why I Built It

Third-party booking and shopping portals routinely display total stay prices in foreign currencies, bury per-night unit costs, or scatter offer exclusions across fine print. Instead of building a full web app or scraper to compare listings, you can inject a ~150-line vanilla JavaScript overlay directly into the page you are already looking at.

This repository generalizes three real-world personal Chrome extensions into one modular, zero-build starter. You can load it unpacked in 30 seconds, test it against a local mock page, and adapt it to any site by swapping a JSON rule config—without touching the DOM engine in `src/content.js`.

## Before vs. After (In-Page Overlay)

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

## Real-World Inspiration, What Worked & Honest Caveats

This unified starter distills three personal browser extensions into one declarative engine (`src/content.js`) driven by JSON presets in `examples/`:

| Workflow & Preset | What Worked | Honest Caveats | `manifest.json` Pattern |
| --- | --- | --- | --- |
| **Hopper-style booking portals** (`examples/hopper-currency-per-night.json`) | Live INR currency conversion + per-night hotel math + inline filters | Manual FX/markup in popup; DOM classes shift on site updates | `"https://*.hopper.com/*"` |
| **SmartBuy-style deal & rewards portals** (`examples/smartbuy-deal-finder.json`) | Effective net yield, monthly accelerated-points cap warnings, and fine-print exclusion pills | Manual cap/rate inputs (zero external API calls) | `"https://offers.reward360.in/v2/hotel/*"` |
| **Thai Airways (Royal Orchid Plus) & redemption forms** (`examples/thai-rop-form-helper.json`) | State-safe auto-fill for repetitive passenger/search fields | Replace dummy placeholders in `examples/` before use; controlled inputs may need selector tweaks | `"https://www.thaiairways.com/*"` |

*(Generic demo presets—`examples/portal-currency-and-per-night.json`, `examples/deal-finder-and-cap-tags.json`, and `examples/booking-form-helper.json`—are also included for testing against `examples/demo-portal.html`.)*

## 30-Second Local Setup (Load Unpacked)

1. Clone or download this repository.
2. Open `chrome://extensions` in Chrome and enable **Developer mode** (top right).
3. Click **Load unpacked** and select the `portal-lens-mv3` folder.

To test immediately without logging into any live site:
1. In `chrome://extensions`, click **Details** on **Portal Lens (MV3 Starter)** and toggle on **Allow access to file URLs**.
2. Open `examples/demo-portal.html` in Chrome.
3. Click the **Load More Results** button at the bottom of the demo page to verify that the debounced `MutationObserver` stamps new cards without duplicating badges.

## Adapt It to Your Own Portal in 3 Minutes

1. **Inspect one listing card in DevTools:** Right-click a listing card on your target site → **Inspect**, and copy the outer HTML of one card (plus the URL pattern).
2. **Update `manifest.json`:** Replace `https://*.example-travel-portal.com/*` in `host_permissions` and `content_scripts[0].matches` with your target portal's domain, then click the reload icon on `chrome://extensions`.
3. **Generate a JSON preset:** Paste your card HTML snippet into the prompt in [`PROMPTS.md`](PROMPTS.md) with any AI coding assistant, then import the resulting JSON in the extension popup (**Import JSON**).

## Privacy & Zero-Backend Guarantee

- **Local-only execution:** All price math, regex matching, and DOM filtering run locally in your browser tab.
- **Minimal permissions:** `manifest.json` requests only `["storage"]` (`chrome.storage.local`) to save your FX rate, toggles, and active JSON preset.
- **Zero external calls:** No analytics, no telemetry, no remote API fetches, and no backend server.
