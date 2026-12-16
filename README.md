# PressCalc Pro — Commercial Printing Press Cost Calculator

**PressCalc Pro** is a single-page commercial print estimation and quoting tool built for offset and digital printing presses. It calculates imposition ("ups"), paper stock consumption with spoilage, press setup and impression runs, post-press finishing, overhead, profit margins, and taxes in real time.

---

## Features

- **Job & Imposition Calculator:**
  - Supports standard print sizes (A4, A5, A3, DL, Business Card) and custom dimensions (`mm` or `inches`).
  - Automatically computes optimal pieces per parent sheet (**ups**) across both portrait and landscape orientations.
  - Configurable spoilage/wastage allowance (`%`) to ensure accurate parent-sheet procurement.
- **Paper Stock & Pricing:**
  - Built-in presets for common stocks (90–350 GSM Art Paper, Maplitho, Ivory Board) with editable per-sheet rates.
- **Offset & Digital Press Modeling:**
  - **Offset Lithography:** Calculates CTP plate counts (single-sided or work-and-turn/perfector) and per-1,000 impression pass costs across 1-Color, 2-Color, and 4-Color (CMYK) setups.
  - **Digital Production Press:** Adapts automatically to flat RIP setup charges and per-click impression pricing.
- **Post-Press Finishing & Binding:**
  - Editable unit and batch rates for Matte/Gloss Lamination, Spot UV, Guillotine Trimming, Machine Folding/Creasing, and Binding (Saddle Stitch, Perfect Bound, Spiral/Wiro).
- **Multi-Currency & Margin Controls:**
  - Instant switching between **₹ INR**, **$ USD**, **€ EUR**, and **£ GBP** with localized industry default rates.
  - Real-time shop overhead (`%`), profit margin (`%`), and toggleable GST/Tax calculation.
- **Export & Print Ready:**
  - One-click **Copy Quote Summary** formatted for email or WhatsApp.
  - Dedicated `@media print` stylesheet for clean, client-ready PDF/paper estimates.

---

## Getting Started

No build tools, package managers, or backend servers are required.

1. Download or clone the repository containing `index.html`.
2. Open `index.html` directly in any modern web browser (Chrome, Edge, Firefox, Safari).
3. Select your currency, configure your job parameters, and adjust unit rates as needed.

*(Note: Uses Google Fonts via CDN for typography.)*

---

## Cost Calculation Formula

1. **Parent Sheets Required:**
   - Base Sheets = ceil(Quantity / Ups per Sheet)
   - Total Sheets = ceil(Base Sheets * (1 + Spoilage % / 100))

2. **Press Impressions:**
   - Total Impressions = Total Sheets * (Double-Sided ? 2 : 1)

3. **Final Quote:**
   - Direct Cost = Paper + Pre-Press/Plates + Printing Run + Finishing
   - Subtotal = Direct Cost + Overhead + Profit Margin
   - Grand Total = Subtotal + Tax (if enabled)

---

## License

MIT License — free to use, modify, and distribute for commercial or personal print shops.
