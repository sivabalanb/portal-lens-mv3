(() => {
  "use strict";

  const DEFAULT_CONFIG = {
    presetId: "portal-currency-and-per-night",
    presetName: "Currency & Per-Night Math",
    enabled: true,
    cardSelector: ".listing-card, [data-listing-card]",
    badgeTargetSelector: ".card-badges, .listing-title, h3, h2",
    currency: {
      enabled: true,
      priceRegex: "(?:US)?\\$\\s?(\\d{1,3}(?:,\\d{3})*(?:\\.\\d{1,2})?)",
      targetLocale: "en-IN",
      targetCurrency: "INR",
      fxRate: 84.5,
      markupPct: 3.5,
      minConvertThreshold: 10
    },
    unitMath: {
      enabled: true,
      unitLabel: "night",
      defaultUnits: 1,
      checkInParam: "checkInDate",
      checkOutParam: "checkOutDate",
      cardUnitRegex: "(\\d+)\\s+nights?",
      explicitPerNightRegex: "per night|\\/\\s*night|nightly"
    },
    savings: {
      enabled: true,
      returnPct: 12.0,
      monthlyCap: 50000,
      label: "Est. Return",
      routeOverrides: []
    },
    filters: {
      hideExcluded: false,
      selectedTag: "all",
      maxUnitCost: ""
    },
    tagRules: [
      {
        id: "multiplier-5x",
        label: "5X Multiplier",
        pattern: "\\b(partner chain|featured collection|preferred tier)\\b",
        flags: "i",
        tone: "info",
        exclude: false
      },
      {
        id: "transfer-bonus",
        label: "Transfer Bonus",
        pattern: "\\b(points eligible|flexible rate|member rate)\\b",
        flags: "i",
        tone: "success",
        exclude: false
      },
      {
        id: "exclusion-warning",
        label: "Exclusion Warning",
        pattern: "\\b(non-refundable|prepaid voucher|excluded from points|sold out)\\b",
        flags: "i",
        tone: "danger",
        exclude: true
      }
    ],
    formHelpers: []
  };

  let activeConfig = structuredClone(DEFAULT_CONFIG);
  let debounceTimer = null;

  function mergeConfig(base, override) {
    if (!override || typeof override !== "object") return structuredClone(base);
    return {
      ...base,
      ...override,
      currency: { ...base.currency, ...(override.currency || {}) },
      unitMath: { ...base.unitMath, ...(override.unitMath || {}) },
      savings: { ...base.savings, ...(override.savings || {}) },
      filters: { ...base.filters, ...(override.filters || {}) },
      tagRules: Array.isArray(override.tagRules) ? override.tagRules : base.tagRules,
      formHelpers: Array.isArray(override.formHelpers) ? override.formHelpers : base.formHelpers
    };
  }

  function getActiveReturnPct() {
    const basePct = Number(activeConfig.savings?.returnPct || 0);
    const overrides = activeConfig.savings?.routeOverrides || [];
    const path = window.location.pathname || "";
    for (const ov of overrides) {
      if (ov.pathIncludes && path.includes(ov.pathIncludes)) {
        return Number(ov.returnPct ?? basePct);
      }
    }
    return basePct;
  }

  function formatMoney(amount) {
    const locale = activeConfig.currency.targetLocale || "en-US";
    const currency = activeConfig.currency.targetCurrency || "USD";
    try {
      return new Intl.NumberFormat(locale, {
        style: "currency",
        currency,
        maximumFractionDigits: 0
      }).format(amount);
    } catch {
      return `${currency} ${Math.round(amount).toLocaleString()}`;
    }
  }

  function getUrlUnits() {
    try {
      const params = new URLSearchParams(window.location.search);
      const inVal = params.get(activeConfig.unitMath.checkInParam || "checkInDate");
      const outVal = params.get(activeConfig.unitMath.checkOutParam || "checkOutDate");
      if (inVal && outVal) {
        const diff = Math.round((new Date(outVal + "T00:00:00") - new Date(inVal + "T00:00:00")) / (1000 * 60 * 60 * 24));
        if (diff >= 1 && diff <= 60) return diff;
      }
    } catch {}
    return Math.max(1, Number(activeConfig.unitMath.defaultUnits) || 1);
  }

  function getCardUnits(card) {
    if (card && activeConfig.unitMath.cardUnitRegex) {
      try {
        const re = new RegExp(activeConfig.unitMath.cardUnitRegex, "i");
        const m = (card.innerText || "").match(re);
        if (m && m[1]) {
          const parsed = parseInt(m[1], 10);
          if (parsed >= 1 && parsed <= 60) return parsed;
        }
      } catch {}
    }
    return getUrlUnits();
  }

  function convertPriceNode(textNode) {
    if (!activeConfig.currency.enabled) return;
    const parent = textNode.parentElement;
    if (!parent) return;
    if (
      parent.closest("[data-portal-lens-injected='true']") ||
      parent.closest("#portal-lens-toolbar") ||
      ["SCRIPT", "STYLE", "NOSCRIPT", "INPUT", "TEXTAREA", "SELECT"].includes(parent.tagName)
    ) {
      return;
    }

    const text = textNode.nodeValue || "";
    let priceRe;
    try {
      priceRe = new RegExp(activeConfig.currency.priceRegex, "g");
    } catch {
      return;
    }
    if (!priceRe.test(text)) return;
    priceRe.lastIndex = 0;

    const style = window.getComputedStyle(parent);
    const isStrikethrough =
      style.textDecorationLine.includes("line-through") ||
      parent.tagName === "S" ||
      parent.tagName === "DEL";

    const contextText = (parent.parentElement?.innerText || "").toLowerCase();
    let isExplicitPerNight = false;
    if (activeConfig.unitMath.explicitPerNightRegex) {
      try {
        isExplicitPerNight = new RegExp(activeConfig.unitMath.explicitPerNightRegex, "i").test(contextText);
      } catch {}
    }

    const card = parent.closest(activeConfig.cardSelector);
    const units = getCardUnits(card);
    const multiplier =
      Number(activeConfig.currency.fxRate || 1) *
      (1 + Number(activeConfig.currency.markupPct || 0) / 100);
    const activeReturnPct = getActiveReturnPct();

    const wrapper = document.createElement("span");
    wrapper.className = "pl-price-wrap";
    wrapper.setAttribute("data-portal-lens-injected", "true");

    let lastIndex = 0;
    let match;

    while ((match = priceRe.exec(text)) !== null) {
      if (match.index > lastIndex) {
        wrapper.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
      }

      const rawNum = parseFloat(String(match[1]).replace(/,/g, ""));
      if (!Number.isFinite(rawNum) || rawNum < (activeConfig.currency.minConvertThreshold || 0)) {
        wrapper.appendChild(document.createTextNode(match[0]));
        lastIndex = priceRe.lastIndex;
        continue;
      }

      const converted = rawNum * multiplier;
      const priceSpan = document.createElement("span");
      priceSpan.className = "pl-converted-price";
      priceSpan.textContent = formatMoney(converted);
      priceSpan.title = `Original: ${match[0]} (FX ${activeConfig.currency.fxRate} + ${activeConfig.currency.markupPct}% markup)`;
      wrapper.appendChild(priceSpan);

      if (!isStrikethrough) {
        const unitCost = isExplicitPerNight ? converted : converted / units;
        if (card && !card.dataset.portalLensUnitCost) {
          card.dataset.portalLensUnitCost = String(Math.round(unitCost));
        }

        if (activeConfig.unitMath.enabled && units > 1 && !isExplicitPerNight) {
          const unitBadge = document.createElement("span");
          unitBadge.className = "pl-pill pl-tone-info";
          unitBadge.textContent = `${formatMoney(unitCost)}/${activeConfig.unitMath.unitLabel || "unit"} (${units})`;
          wrapper.appendChild(unitBadge);
        }

        if (activeConfig.savings.enabled && activeReturnPct > 0) {
          const returnAmt = converted * (activeReturnPct / 100);
          const netAmt = converted - returnAmt;
          const overCap =
            activeConfig.savings.monthlyCap > 0 && converted > activeConfig.savings.monthlyCap;

          const savBadge = document.createElement("span");
          savBadge.className = `pl-pill ${overCap ? "pl-tone-warning" : "pl-tone-success"}`;
          savBadge.textContent = `Net ${formatMoney(netAmt)} (-${formatMoney(returnAmt)})${overCap ? " ⚠️ Cap" : ""}`;
          savBadge.title = `${activeConfig.savings.label || "Est. Return"}: ${activeReturnPct}%`;
          wrapper.appendChild(savBadge);
        }
      }

      lastIndex = priceRe.lastIndex;
    }

    if (lastIndex < text.length) {
      wrapper.appendChild(document.createTextNode(text.slice(lastIndex)));
    }

    parent.replaceChild(wrapper, textNode);
  }

  function scanPrices(root) {
    if (!root || !activeConfig.currency.enabled) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    const nodes = [];
    let current;
    while ((current = walker.nextNode())) {
      if (current.nodeValue && current.nodeValue.trim()) {
        nodes.push(current);
      }
    }
    nodes.forEach(convertPriceNode);
  }

  function annotateCards() {
    const selector = activeConfig.cardSelector;
    if (!selector) return;

    const cards = document.querySelectorAll(selector);
    cards.forEach((card) => {
      if (card.closest("#portal-lens-toolbar")) return;
      const text = card.innerText || "";
      const matchedIds = [];
      let isExcluded = false;

      if (!card.hasAttribute("data-portal-lens-injected")) {
        card.setAttribute("data-portal-lens-injected", "true");
      }

      let badgeRow = card.querySelector(":scope .pl-badge-row[data-portal-lens-injected='true']");
      if (!badgeRow) {
        badgeRow = document.createElement("div");
        badgeRow.className = "pl-badge-row";
        badgeRow.setAttribute("data-portal-lens-injected", "true");

        const target =
          (activeConfig.badgeTargetSelector && card.querySelector(activeConfig.badgeTargetSelector)) ||
          card;
        if (target === card) {
          card.prepend(badgeRow);
        } else {
          target.insertAdjacentElement("afterend", badgeRow);
        }
      } else {
        badgeRow.replaceChildren();
      }

      for (const rule of activeConfig.tagRules || []) {
        if (!rule.pattern) continue;
        try {
          const re = new RegExp(rule.pattern, rule.flags || "i");
          if (re.test(text)) {
            matchedIds.push(rule.id || rule.label);
            if (rule.exclude) isExcluded = true;

            const pill = document.createElement("span");
            const tone = ["info", "success", "warning", "danger"].includes(rule.tone)
              ? rule.tone
              : "info";
            pill.className = `pl-pill pl-tone-${tone}`;
            pill.textContent = rule.label;
            badgeRow.appendChild(pill);
          }
        } catch {}
      }

      card.dataset.portalLensTags = matchedIds.join(",");
      card.dataset.portalLensExcluded = isExcluded ? "true" : "false";
    });

    applyClientFilters();
  }

  function applyClientFilters() {
    const selector = activeConfig.cardSelector;
    if (!selector) return;

    const { hideExcluded, selectedTag, maxUnitCost } = activeConfig.filters || {};
    const maxCostNum = Number(maxUnitCost);
    const hasMaxCost = Number.isFinite(maxCostNum) && maxCostNum > 0;

    document.querySelectorAll(selector).forEach((card) => {
      const isExcluded = card.dataset.portalLensExcluded === "true";
      const tags = (card.dataset.portalLensTags || "").split(",").filter(Boolean);
      const unitCost = Number(card.dataset.portalLensUnitCost || 0);

      let hide = false;
      if (hideExcluded && isExcluded) hide = true;
      if (selectedTag && selectedTag !== "all" && !tags.includes(selectedTag)) hide = true;
      if (hasMaxCost && unitCost > 0 && unitCost > maxCostNum) hide = true;

      card.classList.toggle("pl-card-hidden", hide);
      card.classList.toggle("pl-card-dimmed", !hide && isExcluded);
    });
  }

  function setNativeInputValue(el, value) {
    const proto = el.tagName === "TEXTAREA"
      ? window.HTMLTextAreaElement.prototype
      : window.HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
    if (setter) {
      setter.call(el, value);
    } else {
      el.value = value;
    }
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function findRadioByLabel(selector, labelPattern) {
    const radios = [...document.querySelectorAll(selector)];
    let re;
    try {
      re = new RegExp(labelPattern, "i");
    } catch {
      return null;
    }
    return radios.find((radio) => {
      const label = radio.id
        ? document.querySelector(`label[for="${CSS.escape(radio.id)}"]`)
        : radio.closest("label");
      const txt = (label?.innerText || label?.textContent || "").trim();
      return re.test(txt);
    }) || null;
  }

  async function runFormHelper(helper) {
    const statusEl = document.getElementById("pl-helper-status");
    const steps = Array.isArray(helper.steps) ? helper.steps : [];
    const interval = Number(helper.intervalMs) || 250;
    let applied = 0;
    let missing = 0;

    for (const step of steps) {
      if (step.action === "selectRadioByLabel") {
        const radio = findRadioByLabel(step.selector, step.labelPattern || "");
        if (!radio) {
          missing++;
        } else if (!radio.checked && !radio.disabled) {
          radio.click();
          applied++;
        }
        await new Promise((r) => setTimeout(r, interval));
        continue;
      }

      const el = document.querySelector(step.selector);
      if (!el) {
        missing++;
        if (helper.continueOnFailure === false) break;
        continue;
      }

      if (step.action === "click") {
        const alreadyActive =
          (step.activeClass && el.classList.contains(step.activeClass)) ||
          (step.activeAttr && el.getAttribute(step.activeAttr) === (step.activeValue || "true"));
        if (!alreadyActive) {
          el.click();
          applied++;
        }
      } else if (step.action === "check") {
        if (!el.checked && !el.disabled) {
          el.click();
          applied++;
        }
      } else if (step.action === "setValue") {
        const targetVal = String(step.value ?? "");
        if (el.value !== targetVal) {
          setNativeInputValue(el, targetVal);
          applied++;
        }
      }
      await new Promise((r) => setTimeout(r, interval));
    }

    if (statusEl) {
      if (applied > 0) {
        statusEl.textContent = `Applied "${helper.label}" (${applied} updates${missing ? `, ${missing} skipped` : ""})`;
      } else if (missing > 0) {
        statusEl.textContent = `"${helper.label}": ${missing} target(s) not found on this page`;
      } else {
        statusEl.textContent = `"${helper.label}" already set`;
      }
    }
  }

  function injectToolbar() {
    const existing = document.getElementById("portal-lens-toolbar");
    if (existing) existing.remove();
    if (!activeConfig.enabled) return;

    const bar = document.createElement("div");
    bar.id = "portal-lens-toolbar";

    const left = document.createElement("div");
    left.className = "pl-toolbar-group";

    const brand = document.createElement("span");
    brand.className = "pl-brand";
    brand.textContent = "Portal Lens";
    left.appendChild(brand);

    const meta = document.createElement("span");
    meta.className = "pl-meta";
    meta.textContent = `${activeConfig.presetName || "Custom"} · 1 = ${activeConfig.currency.fxRate} ${activeConfig.currency.targetCurrency} (+${activeConfig.currency.markupPct}%)`;
    left.appendChild(meta);

    const hideBtn = document.createElement("button");
    hideBtn.className = `pl-btn ${activeConfig.filters.hideExcluded ? "pl-btn-active" : ""}`;
    hideBtn.textContent = activeConfig.filters.hideExcluded ? "Hide Excluded: ON" : "Hide Excluded: OFF";
    hideBtn.addEventListener("click", async () => {
      activeConfig.filters.hideExcluded = !activeConfig.filters.hideExcluded;
      hideBtn.textContent = activeConfig.filters.hideExcluded ? "Hide Excluded: ON" : "Hide Excluded: OFF";
      hideBtn.classList.toggle("pl-btn-active", activeConfig.filters.hideExcluded);
      applyClientFilters();
      await chrome.storage.local.set({ activeConfig });
    });
    left.appendChild(hideBtn);

    const tagSelect = document.createElement("select");
    tagSelect.className = "pl-select";
    const allOpt = document.createElement("option");
    allOpt.value = "all";
    allOpt.textContent = "All Tags";
    tagSelect.appendChild(allOpt);
    for (const rule of activeConfig.tagRules || []) {
      const opt = document.createElement("option");
      opt.value = rule.id || rule.label;
      opt.textContent = rule.label;
      tagSelect.appendChild(opt);
    }
    tagSelect.value = activeConfig.filters.selectedTag || "all";
    tagSelect.addEventListener("change", () => {
      activeConfig.filters.selectedTag = tagSelect.value;
      applyClientFilters();
    });
    left.appendChild(tagSelect);

    const maxInput = document.createElement("input");
    maxInput.type = "number";
    maxInput.className = "pl-input";
    maxInput.placeholder = `Max/${activeConfig.unitMath.unitLabel || "unit"}`;
    maxInput.value = activeConfig.filters.maxUnitCost || "";
    maxInput.addEventListener("input", () => {
      activeConfig.filters.maxUnitCost = maxInput.value;
      applyClientFilters();
    });
    left.appendChild(maxInput);

    for (const helper of activeConfig.formHelpers || []) {
      const helperBtn = document.createElement("button");
      helperBtn.className = "pl-btn pl-btn-helper";
      helperBtn.textContent = helper.label || "Run Form Helper";
      helperBtn.addEventListener("click", () => runFormHelper(helper));
      left.appendChild(helperBtn);
    }

    const right = document.createElement("div");
    right.className = "pl-toolbar-group";
    const status = document.createElement("span");
    status.id = "pl-helper-status";
    status.className = "pl-meta";
    status.textContent = "Local-only · Zero network calls";
    right.appendChild(status);

    bar.appendChild(left);
    bar.appendChild(right);
    document.body.prepend(bar);
  }

  function processPage() {
    if (!activeConfig.enabled) return;
    scanPrices(document.body);
    annotateCards();
  }

  const observer = new MutationObserver((mutations) => {
    if (!activeConfig.enabled) return;
    let relevant = false;
    for (const mutation of mutations) {
      for (const added of mutation.addedNodes) {
        if (added.id === "portal-lens-toolbar") continue;
        if (added.nodeType === Node.ELEMENT_NODE && !added.hasAttribute("data-portal-lens-injected")) {
          relevant = true;
          break;
        }
      }
      if (relevant) break;
    }
    if (relevant) {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(processPage, 180);
    }
  });

  async function init() {
    const stored = await chrome.storage.local.get(["activeConfig"]);
    if (stored.activeConfig) {
      activeConfig = mergeConfig(DEFAULT_CONFIG, stored.activeConfig);
    }
    injectToolbar();
    processPage();
    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.activeConfig) {
      activeConfig = mergeConfig(DEFAULT_CONFIG, changes.activeConfig.newValue);
      injectToolbar();
      processPage();
    }
  });

  init();
})();
