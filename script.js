const CURRENCIES = {
  INR: {
    symbol: "₹",
    defaults: {
      sheetRate: 8.5,
      plateRate: 350,
      impressionRate: 450,
      digitalSetup: 150,
      clickRate: 6.5,
      rateLamination: 2.2,
      rateSpotUV: 1200,
      rateCutting: 300,
      rateFolding: 0.35,
      rateBinding: 2.5,
      taxPct: 18,
    },
  },
  USD: {
    symbol: "$",
    defaults: {
      sheetRate: 0.18,
      plateRate: 18,
      impressionRate: 25,
      digitalSetup: 10,
      clickRate: 0.08,
      rateLamination: 0.05,
      rateSpotUV: 35,
      rateCutting: 15,
      rateFolding: 0.015,
      rateBinding: 0.12,
      taxPct: 7,
    },
  },
  EUR: {
    symbol: "€",
    defaults: {
      sheetRate: 0.16,
      plateRate: 16,
      impressionRate: 22,
      digitalSetup: 10,
      clickRate: 0.07,
      rateLamination: 0.045,
      rateSpotUV: 30,
      rateCutting: 14,
      rateFolding: 0.015,
      rateBinding: 0.11,
      taxPct: 19,
    },
  },
  GBP: {
    symbol: "£",
    defaults: {
      sheetRate: 0.14,
      plateRate: 15,
      impressionRate: 20,
      digitalSetup: 8,
      clickRate: 0.06,
      rateLamination: 0.04,
      rateSpotUV: 28,
      rateCutting: 12,
      rateFolding: 0.01,
      rateBinding: 0.1,
      taxPct: 20,
    },
  },
};

// Dimensions stored internally in millimeters (mm)
const SIZE_PRESETS_MM = {
  A4: { w: 210, h: 297 },
  A5: { w: 148, h: 210 },
  A3: { w: 297, h: 420 },
  DL: { w: 99, h: 210 },
  CARD: { w: 89, h: 51 },
};

const PARENT_SHEETS_MM = {
  SRA3: { w: 320, h: 450, label: "SRA3 (320 × 450 mm)" },
  "20x30": { w: 508, h: 762, label: "20 × 30 in" },
  "23x36": { w: 584, h: 914, label: "23 × 36 in" },
  "25x36": { w: 635, h: 914, label: "25 × 36 in" },
};

const el = (id) => document.getElementById(id);

let lastSummaryText = "";

function mmToUnit(mm, unit) {
  return unit === "in" ? mm / 25.4 : mm;
}

function unitToMm(val, unit) {
  return unit === "in" ? val * 25.4 : val;
}

function formatMoney(amount, symbol) {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${symbol}${safe.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function computeImposition(pieceWmm, pieceHmm, bleedMm, sheetWmm, sheetHmm) {
  const cellW = pieceWmm + bleedMm * 2;
  const cellH = pieceHmm + bleedMm * 2;

  if (cellW <= 0 || cellH <= 0) {
    return { ups: 1, cols: 1, rows: 1, rotated: false };
  }

  // Option A: Standard orientation
  const colsA = Math.floor(sheetWmm / cellW);
  const rowsA = Math.floor(sheetHmm / cellH);
  const upsA = Math.max(0, colsA * rowsA);

  // Option B: Rotated 90 degrees
  const colsB = Math.floor(sheetWmm / cellH);
  const rowsB = Math.floor(sheetHmm / cellW);
  const upsB = Math.max(0, colsB * rowsB);

  if (upsB > upsA) {
    return { ups: upsB, cols: colsB, rows: rowsB, rotated: true };
  }
  return {
    ups: Math.max(1, upsA),
    cols: Math.max(1, colsA),
    rows: Math.max(1, rowsA),
    rotated: false,
  };
}

function applyPresetIfNotCustom() {
  const presetKey = el("sizePreset").value;
  const unit = el("unitSelect").value;
  if (presetKey !== "CUSTOM" && SIZE_PRESETS_MM[presetKey]) {
    const { w, h } = SIZE_PRESETS_MM[presetKey];
    const decimals = unit === "in" ? 2 : 1;
    el("trimWidth").value = Number(mmToUnit(w, unit).toFixed(decimals));
    el("trimHeight").value = Number(mmToUnit(h, unit).toFixed(decimals));
  }
}

function syncUnitLabels() {
  const unit = el("unitSelect").value;
  document.querySelectorAll(".unit-label").forEach((node) => {
    node.textContent = unit;
  });
}

function syncCurrencyLabels(symbol) {
  document.querySelectorAll(".curr-symbol").forEach((node) => {
    node.textContent = symbol;
  });
}

function applyCurrencyDefaults() {
  const currCode = el("currencySelect").value;
  const cfg = CURRENCIES[currCode] || CURRENCIES.INR;
  const d = cfg.defaults;

  el("sheetRate").value = d.sheetRate;
  el("plateRate").value = d.plateRate;
  el("impressionRate").value = d.impressionRate;
  el("digitalSetup").value = d.digitalSetup;
  el("clickRate").value = d.clickRate;
  el("rateLamination").value = d.rateLamination;
  el("rateSpotUV").value = d.rateSpotUV;
  el("rateCutting").value = d.rateCutting;
  el("rateFolding").value = d.rateFolding;
  if (el("bindingType").value !== "none" && Number(el("rateBinding").value) === 0) {
    el("rateBinding").value = d.rateBinding;
  }
  el("taxPct").value = d.taxPct;
  syncCurrencyLabels(cfg.symbol);
}

function calculate() {
  const currCode = el("currencySelect").value;
  const symbol = (CURRENCIES[currCode] || CURRENCIES.INR).symbol;
  syncCurrencyLabels(symbol);

  const unit = el("unitSelect").value;
  const qty = Math.max(1, Math.floor(Number(el("quantity").value) || 0));
  const trimWmm = Math.max(1, unitToMm(Number(el("trimWidth").value) || 1, unit));
  const trimHmm = Math.max(1, unitToMm(Number(el("trimHeight").value) || 1, unit));
  const bleedMm = Math.max(0, unitToMm(Number(el("bleedMargin").value) || 0, unit));

  const parentKey = el("parentSheet").value;
  const parentSheet = PARENT_SHEETS_MM[parentKey] || PARENT_SHEETS_MM["20x30"];

  const imp = computeImposition(trimWmm, trimHmm, bleedMm, parentSheet.w, parentSheet.h);
  const netSheets = Math.ceil(qty / imp.ups);

  const sheetRate = Math.max(0, Number(el("sheetRate").value) || 0);
  const spoilagePct = Math.max(0, Number(el("spoilagePct").value) || 0);
  const grossSheets = Math.ceil(netSheets * (1 + spoilagePct / 100));
  const paperCost = grossSheets * sheetRate;

  const pressType = el("pressType").value;
  const colors = Number(el("colorMode").value) || 4;
  const sides = Number(el("printSides").value) || 2;
  const totalImpressions = grossSheets * sides;

  let pressCost = 0;
  let pressLabel = "Plates & Press Run";

  if (pressType === "offset") {
    el("offsetFields").classList.remove("hidden");
    el("digitalFields").classList.add("hidden");

    const plateRate = Math.max(0, Number(el("plateRate").value) || 0);
    const impressionRate = Math.max(0, Number(el("impressionRate").value) || 0);
    const plateCount = colors * sides;
    const plateCost = plateCount * plateRate;
    const runCost = (totalImpressions / 1000) * impressionRate;
    pressCost = plateCost + runCost;
    pressLabel = `Offset (${plateCount} plates + ${totalImpressions.toLocaleString()} imp.)`;

    el("plateCountNote").textContent = `${plateCount} plates required (${colors} front${
      sides === 2 ? ` + ${colors} back` : ""
    })`;
    el("impressionCountNote").textContent = `${totalImpressions.toLocaleString()} total impressions`;
  } else {
    el("offsetFields").classList.add("hidden");
    el("digitalFields").classList.remove("hidden");

    const setupFee = Math.max(0, Number(el("digitalSetup").value) || 0);
    const clickRate = Math.max(0, Number(el("clickRate").value) || 0);
    const clicks = totalImpressions * imp.ups;
    pressCost = setupFee + clicks * clickRate;
    pressLabel = `Digital RIP + ${clicks.toLocaleString()} clicks`;
  }

  // Finishing & Binding
  let finishCost = 0;

  if (el("chkLamination").checked) {
    const rate = Math.max(0, Number(el("rateLamination").value) || 0);
    finishCost += grossSheets * rate;
  }

  if (el("chkSpotUV").checked) {
    const rate = Math.max(0, Number(el("rateSpotUV").value) || 0);
    finishCost += rate;
  }

  if (el("chkCutting").checked) {
    const rate = Math.max(0, Number(el("rateCutting").value) || 0);
    finishCost += rate;
  }

  if (el("chkFolding").checked) {
    const rate = Math.max(0, Number(el("rateFolding").value) || 0);
    finishCost += qty * rate;
  }

  const bindingType = el("bindingType").value;
  const bindingRate = Math.max(0, Number(el("rateBinding").value) || 0);
  if (bindingType !== "none") {
    finishCost += qty * bindingRate;
  }

  // Overheads, Profit & Tax
  const overheadPct = Math.max(0, Number(el("overheadPct").value) || 0);
  const profitPct = Math.max(0, Number(el("profitPct").value) || 0);
  const enableTax = el("enableTax").checked;
  const taxPct = Math.max(0, Number(el("taxPct").value) || 0);

  const directCost = paperCost + pressCost + finishCost;
  const overheadAmt = directCost * (overheadPct / 100);
  const profitAmt = (directCost + overheadAmt) * (profitPct / 100);
  const markupTotal = overheadAmt + profitAmt;
  const subtotal = directCost + markupTotal;
  const taxAmt = enableTax ? subtotal * (taxPct / 100) : 0;
  const grandTotal = subtotal + taxAmt;
  const unitCost = qty > 0 ? grandTotal / qty : 0;

  // Update Imposition & Sheet UI
  el("upsDisplay").textContent = `${imp.ups} Ups`;
  el("upsOrientation").textContent = `(${imp.cols} × ${imp.rows}${
    imp.rotated ? ", rotated" : ""
  } per parent sheet)`;
  el("netSheetsDisplay").textContent = netSheets.toLocaleString();
  el("grossSheetsDisplay").textContent = `${grossSheets.toLocaleString()} sheets`;

  // Update Summary Card
  el("grandTotalDisplay").textContent = formatMoney(grandTotal, symbol);
  el("unitCostDisplay").textContent = formatMoney(unitCost, symbol);
  el("sumSheetCount").textContent = grossSheets.toLocaleString();
  el("sumPaper").textContent = formatMoney(paperCost, symbol);
  el("sumPressLabel").textContent = pressLabel;
  el("sumPress").textContent = formatMoney(pressCost, symbol);
  el("sumFinish").textContent = formatMoney(finishCost, symbol);
  el("sumDirect").textContent = formatMoney(directCost, symbol);
  el("sumMarkup").textContent = formatMoney(markupTotal, symbol);

  el("taxRow").classList.toggle("hidden", !enableTax);
  el("sumTaxPct").textContent = taxPct;
  el("sumTax").textContent = formatMoney(taxAmt, symbol);

  // Breakdown Bar
  const totalForBar = Math.max(grandTotal, 0.01);
  const pPaper = (paperCost / totalForBar) * 100;
  const pPress = (pressCost / totalForBar) * 100;
  const pFinish = (finishCost / totalForBar) * 100;
  const pMarkup = Math.max(0, 100 - pPaper - pPress - pFinish);

  el("barPaper").style.width = `${pPaper.toFixed(1)}%`;
  el("barPress").style.width = `${pPress.toFixed(1)}%`;
  el("barFinish").style.width = `${pFinish.toFixed(1)}%`;
  el("barMarkup").style.width = `${pMarkup.toFixed(1)}%`;

  // Print metadata
  const jobTitle = el("jobTitle").value.trim() || "Standard Print Job";
  el("printJobMeta").textContent = `${jobTitle} • Qty: ${qty.toLocaleString()} • ${imp.ups} Ups • ${
    pressType === "offset" ? "Offset" : "Digital"
  }`;
  el("printDate").textContent = new Date().toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  // Store plain-text summary for clipboard copy
  lastSummaryText = [
    `PRINT QUOTE: ${jobTitle}`,
    `Quantity: ${qty.toLocaleString()} pcs (${imp.ups} ups, ${grossSheets.toLocaleString()} parent sheets)`,
    `Paper Stock: ${formatMoney(paperCost, symbol)}`,
    `Press (${pressType.toUpperCase()}): ${formatMoney(pressCost, symbol)}`,
    `Finishing & Binding: ${formatMoney(finishCost, symbol)}`,
    `Overhead & Margin: ${formatMoney(markupTotal, symbol)}`,
    ...(enableTax ? [`Tax (${taxPct}%): ${formatMoney(taxAmt, symbol)}`] : []),
    `------------------------`,
    `TOTAL ESTIMATE: ${formatMoney(grandTotal, symbol)} (${formatMoney(unitCost, symbol)} / pc)`,
  ].join("
");
}

function bindEvents() {
  const inputIds = [
    "jobTitle",
    "quantity",
    "trimWidth",
    "trimHeight",
    "bleedMargin",
    "parentSheet",
    "paperStock",
    "sheetRate",
    "spoilagePct",
    "pressType",
    "colorMode",
    "printSides",
    "plateRate",
    "impressionRate",
    "digitalSetup",
    "clickRate",
    "chkLamination",
    "rateLamination",
    "chkSpotUV",
    "rateSpotUV",
    "chkCutting",
    "rateCutting",
    "chkFolding",
    "rateFolding",
    "bindingType",
    "rateBinding",
    "overheadPct",
    "profitPct",
    "enableTax",
    "taxPct",
  ];

  inputIds.forEach((id) => {
    el(id).addEventListener("input", calculate);
    el(id).addEventListener("change", calculate);
  });

  el("sizePreset").addEventListener("change", () => {
    applyPresetIfNotCustom();
    calculate();
  });

  el("unitSelect").addEventListener("change", () => {
    const newUnit = el("unitSelect").value;
    const prevUnit = newUnit === "in" ? "mm" : "in";
    const decimals = newUnit === "in" ? 2 : 1;

    ["trimWidth", "trimHeight", "bleedMargin"].forEach((id) => {
      const mmVal = unitToMm(Number(el(id).value) || 0, prevUnit);
      el(id).value = Number(mmToUnit(mmVal, newUnit).toFixed(decimals));
    });

    syncUnitLabels();
    calculate();
  });

  el("currencySelect").addEventListener("change", () => {
    applyCurrencyDefaults();
    calculate();
  });

  el("bindingType").addEventListener("change", () => {
    const currCode = el("currencySelect").value;
    const defaultBind = (CURRENCIES[currCode] || CURRENCIES.INR).defaults.rateBinding;
    if (el("bindingType").value !== "none" && Number(el("rateBinding").value) === 0) {
      el("rateBinding").value = defaultBind;
    } else if (el("bindingType").value === "none") {
      el("rateBinding").value = 0;
    }
    calculate();
  });

  document.querySelectorAll(".pill[data-qty]").forEach((btn) => {
    btn.addEventListener("click", () => {
      el("quantity").value = btn.dataset.qty;
      calculate();
    });
  });

  el("resetBtn").addEventListener("click", () => {
    el("jobTitle").value = "";
    el("quantity").value = 2000;
    el("sizePreset").value = "A4";
    el("unitSelect").value = "mm";
    el("parentSheet").value = "20x30";
    el("bleedMargin").value = 3;
    el("paperStock").value = "130";
    el("spoilagePct").value = 5;
    el("pressType").value = "offset";
    el("colorMode").value = "4";
    el("printSides").value = "2";
    el("chkLamination").checked = true;
    el("chkSpotUV").checked = false;
    el("chkCutting").checked = true;
    el("chkFolding").checked = false;
    el("bindingType").value = "none";
    el("rateBinding").value = 0;
    el("overheadPct").value = 10;
    el("profitPct").value = 20;
    el("enableTax").checked = true;
    el("currencySelect").value = "INR";

    syncUnitLabels();
    applyPresetIfNotCustom();
    applyCurrencyDefaults();
    calculate();
  });

  el("copyQuoteBtn").addEventListener("click", async () => {
    const feedback = el("copyFeedback");
    try {
      await navigator.clipboard.writeText(lastSummaryText);
      feedback.textContent = "Quote summary copied to clipboard.";
    } catch {
      feedback.textContent = "Clipboard access unavailable in this browser context.";
    }
    setTimeout(() => {
      feedback.textContent = "";
    }, 3000);
  });

  el("printQuoteBtn").addEventListener("click", () => {
    calculate();
    window.print();
  });
}

document.addEventListener("DOMContentLoaded", () => {
  syncUnitLabels();
  applyPresetIfNotCustom();
  applyCurrencyDefaults();
  bindEvents();
  calculate();
});
