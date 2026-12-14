# Portal Lens (MV3 Starter)

A zero-build Manifest V3 Chrome extension starter for fixing third-party websites that hide currency conversions, per-night math, or offer exclusions.

## What This Is & Why I Built It

Third-party booking and shopping portals routinely display total stay prices in foreign currencies, bury per-night unit costs, or scatter offer exclusions across fine print. Instead of building a full web app or scraper to compare listings, you can inject a ~150-line vanilla JavaScript overlay directly into the page you are already looking at.

This repository generalizes three real-world personal Chrome extensions into one modular, zero-build starter. You can load it unpacked in 30 seconds, test it against a local mock page, and adapt it to any site by swapping a JSON rule config—without touching the DOM engine in `src/content.js`.

## Real-World Inspiration

This unified starter grew out of three personal browser extensions built to fix everyday friction on travel and rewards portals:

- **Hopper-style booking portals:** Injecting local INR currency conversions, per-night hotel math, and inline filters where foreign currencies and total-stay pricing slow down comparisons.
- **SmartBuy-style deal & rewards portals:** Surfacing effective net yield, monthly accelerated-points cap warnings, and fine-print exclusion tags directly on listing cards.
- **Thai Airways (Royal Orchid Plus) & airline redemption forms:** Auto-filling repetitive passenger and search fields and highlighting award availability without manually re-entering details across searches.

## What Works Well vs. Caveats

**What works well:**
- Instant client-side math with zero backend or API costs.
- Strict local storage (`chrome.storage.local` only) with zero external network requests.
- Resilient `MutationObserver` badge stamping (`data-portal-lens-injected`) that avoids duplicate overlays across dynamic search results and infinite scroll.

**Honest caveats:**
- **DOM selector drift:** Travel and bank portals frequently update their HTML and CSS class names. When a layout changes, selectors in your JSON preset need a quick 2-minute refresh using `PROMPTS.md`.
- **Manual rate & cap inputs:** Because the extension makes zero external API calls for privacy, FX rates, markup percentages, and monthly cap headroom are entered manually in the popup rather than fetched live.
- **Opt-in permissions:** `manifest.json` ships with placeholder domains by default so you explicitly add only the portal URLs you trust.

## Screenshots

![Before and After Overlay](docs/before-after.png)
*Raw portal pricing vs. injected local currency, per-night unit cost, net effective price, and offer/cap pill tags.*

![Extension Popup Settings](docs/popup-preview.png)
*Popup controls for live FX rate, markup percentage, return/cap settings, preset switching, and JSON import/export.*

## 30-Second Local Setup (Load Unpacked)

1. Clone or download this repository.
2. Open `chrome://extensions` in Chrome and enable **Developer mode** (top right).
3. Click **Load unpacked** and select the `portal-lens-mv3` folder.

To test immediately without logging into any live site:
1. In `chrome://extensions`, click **Details** on **Portal Lens (MV3 Starter)** and toggle on **Allow access to file URLs**.
2. Open `examples/demo-portal.html` in Chrome.
3. Click the **Load More Results** button at the bottom of the demo page to verify that the debounced `MutationObserver` stamps new cards without duplicating badges.

## How the 3 Presets Work

| Preset File | Problem It Solves | Key Features Used |
| --- | --- | --- |
| `examples/portal-currency-and-per-night.json` | Foreign-currency portals that hide local billing totals and per-night unit math | FX rate + markup %, per-night division, net return & monthly cap warnings |
| `examples/deal-finder-and-cap-tags.json` | Listing grids where partner chains, spend tiers, or excluded rates are buried in text | Keyword/regex pill badges, exclusion tagging, client-side **Hide Excluded** filter |
| `examples/booking-form-helper.json` | Repetitive multi-click search forms that reset on every visit | State-first `formHelpers` button in the sticky toolbar (clicks/checks only if needed) |

## Adapt It to Your Own Portal in 3 Minutes

1. **Inspect one listing card in DevTools:** Right-click a listing card on your target site → **Inspect**, and copy the outer HTML of one card (plus the URL pattern).
2. **Update `manifest.json`:** Replace `https://*.example-travel-portal.com/*` in `host_permissions` and `content_scripts[0].matches` with your target portal's domain, then click the reload icon on `chrome://extensions`.
3. **Generate a JSON preset:** Paste your card HTML snippet into the prompt in [`PROMPTS.md`](PROMPTS.md) with any AI coding assistant, then import the resulting JSON in the extension popup (**Import JSON**).

## Privacy & Zero-Backend Guarantee

- **Local-only execution:** All price math, regex matching, and DOM filtering run locally in your browser tab.
- **Minimal permissions:** `manifest.json` requests only `["storage"]` (`chrome.storage.local`) to save your FX rate, toggles, and active JSON preset.
- **Zero external calls:** No analytics, no telemetry, no remote API fetches, and no backend server.
