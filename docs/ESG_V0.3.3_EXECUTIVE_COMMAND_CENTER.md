# ESG V0.3.3 Executive Command Center

## Purpose

The ESG Executive Command Center is a no-scroll, presentation-ready management dashboard for LAUGFS Corporation (Rubber) Limited. It replaces the earlier single-page ESG display with four decision views and reads directly from the application's ESG metric records, including the workbook-backed seed data from `ESG Matrics (2).xlsx`.

## Dashboard Views

1. **Executive Overview**
   - Internal ESG control index
   - Target compliance
   - Executive alerts
   - Waste recycling trajectory
   - Stakeholder concern mix
   - Safety and social reconciliation

2. **Environmental Intelligence**
   - GHG emission intensity history
   - Scrap flash waste history
   - Waste recycling history
   - External day/night noise history
   - Target performance matrix
   - Metric freshness

3. **Social & Safety**
   - Total fatalities history
   - Total recordable cases history
   - Official ESG versus operational-register reconciliation
   - Stakeholder concern Pareto analysis
   - Concern distribution and priority ranking

4. **Governance & Data Quality**
   - Workbook-backed data quality
   - Year-by-year metric coverage
   - Source workbook summary
   - Invalid/excluded row review
   - Metric inventory and governance alerts

## Data Rules

- All valid numeric ESG workbook rows are used in the applicable calculations.
- Header or invalid rows remain available through **All Data**, but are excluded from calculations.
- The official TF and TS historical values come from ESG metric records.
- Accident records are used only to reconcile the operational register against the official ESG TS value.
- Stakeholder category values are reconciled against the aggregate stakeholder concern total.
- The ESG control index is an internal management indicator, not an external ESG certification or rating.
- Missing values are displayed as `N/A`; the dashboard does not invent data.

## Presentation and Interaction

- CSS-only 3D card lift and perspective effects
- Animated data columns and dashboard sweep
- Hover tooltips with source, target, year and value
- Click-to-open raw record drill-down
- Full-screen presentation mode
- Automatic view rotation
- Decision Pack JSON export
- Print / PDF support

## Keyboard Controls

| Key | Action |
|---|---|
| `1`–`4` | Open ESG dashboard view |
| `Left` / `Right` | Previous / next ESG view |
| `Space` | Start or stop automatic rotation in presentation mode |
| `Ctrl + F` | Enter or exit full-screen presentation mode |
| `Esc` | Close drill-down or exit full screen |

## Version

HSE & ESG System V0.3.3
