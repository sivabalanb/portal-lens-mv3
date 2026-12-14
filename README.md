# Portal Lens (MV3 Starter)

A zero-build Manifest V3 Chrome extension starter for fixing third-party websites that hide currency conversions, per-night math, or offer exclusions.

## What This Is & Why I Built It

Third-party booking and shopping portals routinely display total stay prices in foreign currencies, bury per-night unit costs, or scatter offer exclusions across fine print. Instead of building a full web app or scraper to compare listings, you can inject a ~150-line vanilla JavaScript overlay directly into the page you are already looking at.

This repository generalizes three real-world personal Chrome extensions into one modular, zero-build starter. You can load it unpacked in 30 seconds, test it against a local mock page, and adapt it to any site by swapping a JSON rule config—without touching the DOM engine in `src/content.js`.

## What Worked, How It Works & Caveats

This unified starter generalizes three personal browser extensions into a single zero-build engine (`src/content.js`) driven by declarative JSON presets in `examples/`:

| Preset File | Portal & Problem Solved | `host_permissions` / `matches` Pattern to Add |
| --- | --- | --- |
| `examples/hopper-currency-per-night.json` | **Hopper:** Converts USD to INR, divides stay totals by `checkInDate`/`checkOutDate` nights (skipping explicit `/night` labels), tags hotel chains & widebody/LCC flights, and applies `/air/` vs. hotel return overrides. | `"https://*.hopper.com/*"` |
| `examples/smartbuy-deal-finder.json` | **SmartBuy:** Targets `div.rounded-xl.bg-white` cards, parses `For X Rooms and Y Nights`, computes accelerated points yield + monthly cap warnings, and tags global hotel chains & separate taxes. | `"https://offers.reward360.in/v2/hotel/*"` |
| `examples/thai-rop-form-helper.json` | **Thai Airways (ROP):** State-first form helper that checks active classes before clicking **One-way** and **Redeem Miles**, selects the **Star Alliance** radio by label, and dispatches native React/Angular input events for passenger placeholders. | `"https://www.thaiairways.com/*"` |

*(The generic `examples/portal-currency-and-per-night.json`, `examples/deal-finder-and-cap-tags.json`, and `examples/booking-form-helper.json` presets remain included for testing against `examples/demo-portal.html`.)*

**What works well:**
- Instant client-side math with zero backend or API costs.
- Strict local storage (`chrome.storage.local` only) with zero external network requests.
- Resilient `MutationObserver` badge stamping (`data-portal-lens-injected`) that avoids duplicate overlays across dynamic search results and infinite scroll.

**Honest caveats:**
- **DOM selector drift:** Travel and bank portals frequently update their HTML and CSS class names (especially hashed classes like `WjTKKjESV0YTRF1xv1MC` or Tailwind wrappers). When a layout changes, selectors in your JSON preset need a quick 2-minute refresh using `PROMPTS.md`.
- **Manual FX & cap updates:** Because the extension makes zero external API calls for privacy, FX rates, markup percentages, and monthly cap headroom are entered manually in the popup rather than fetched live.
- **Replace dummy form placeholders:** `examples/thai-rop-form-helper.json` ships with `"FIRSTNAME"`, `"LASTNAME"`, and `"ROP_MEMBER_ID"` placeholders—update those in your local copy or popup JSON editor before using on a live booking form.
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
