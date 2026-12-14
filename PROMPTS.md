# Generate a Portal Lens Rule Config in 60 Seconds

Use the prompt below with any AI coding assistant. Paste **one** listing card's HTML from Chrome DevTools (Right-click card → **Inspect** → **Copy** → **Copy outerHTML**) so you can adapt `portal-lens-mv3` without editing `src/content.js`.

---

## Copy-Paste Prompt

```text
I am using the `portal-lens-mv3` Chrome extension, which is driven by a declarative JSON config.
Generate a valid JSON config for the website below. Do NOT write JavaScript or modify `src/content.js`.

Here is the JSON schema it expects:
{
  "presetId": "my-custom-portal",
  "presetName": "Short Name",
  "enabled": true,
  "cardSelector": "CSS selector matching each listing card",
  "badgeTargetSelector": "CSS selector inside a card where pill badges should be inserted",
  "currency": {
    "enabled": true,
    "priceRegex": "Regex with capture group 1 for the numeric amount",
    "targetLocale": "en-IN",
    "targetCurrency": "INR",
    "fxRate": 84.5,
    "markupPct": 3.5,
    "minConvertThreshold": 10
  },
  "unitMath": {
    "enabled": true,
    "unitLabel": "night",
    "defaultUnits": 1,
    "checkInParam": "checkInDate",
    "checkOutParam": "checkOutDate",
    "cardUnitRegex": "(\\d+)\\s+nights?"
  },
  "savings": {
    "enabled": true,
    "returnPct": 10.0,
    "monthlyCap": 50000,
    "label": "Est. Return"
  },
  "filters": {
    "hideExcluded": false,
    "selectedTag": "all",
    "maxUnitCost": ""
  },
  "tagRules": [
    {
      "id": "unique-id",
      "label": "Badge Text",
      "pattern": "regex pattern",
      "flags": "i",
      "tone": "info | success | warning | danger",
      "exclude": false
    }
  ],
  "formHelpers": []
}

Requirements:
1. Pick resilient `cardSelector` and `badgeTargetSelector` values from my HTML snippet (avoid brittle hashed CSS classes if semantic attributes or headings exist).
2. Set `priceRegex` to match the currency symbol/format shown in my snippet.
3. Add 2–4 useful `tagRules` based on the text/terms in my snippet (e.g., partner bonus, flexible rate, non-refundable/excluded).
4. Return ONLY valid JSON so I can paste it directly into the extension popup's "Import JSON" box.

Target URL pattern:
<PASTE PORTAL URL HERE>

One listing card HTML from DevTools:
<PASTE OUTERHTML HERE>
```
