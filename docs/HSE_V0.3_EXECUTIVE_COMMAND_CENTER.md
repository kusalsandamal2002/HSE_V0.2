# HSE V0.3 Executive Command Center

## Purpose

This update converts the HSE display into a management command center. It uses the existing app database and the converted Excel data without requiring Excel import during daily use.

## Reviewed data

- 13 accident cases
- 41 training sessions across 2025–2026
- 59 ESG/safety metric rows
- 18 corrective-action summary records
- 5 monthly near-miss / unsafe-condition summaries
- 5 monthly working-hour summaries
- 10 medical-expense summary rows

## Calculation corrections

### Incident rates

The dashboard no longer presents one ambiguous AFR value only.

- **All Incident Rate** = all accident cases × 1,000,000 / working hours
- **TRIR** = recordable cases × 1,000,000 / working hours
- **LTIFR** = lost-time cases × 1,000,000 / working hours
- **Severity Rate** = lost hours × 1,000,000 / working hours

No assumed working-hours value is used. When exposure hours are unavailable, the rate is shown as `N/A`.

### Near-miss reporting

The near-miss KPI uses the monthly `totalReported` values instead of counting monthly summary rows. Source reporting, completed actions, pending actions and closure percentage are calculated separately.

### Medical cost

Monthly medical totals are the primary total when available. Case-level and department-level values are used for analysis and reconciliation without double counting.

### Incident mix

The incident donut uses mutually exclusive First Aid, Medical Treatment, Recordable and Other categories. Lost-time cases are shown as a separate KPI because they may overlap treatment classifications.

## Dashboard views

### 1. Executive Overview

- Core HSE KPI cards
- Mutually exclusive incident mix
- Monthly incident trend
- Department risk hotspots
- CAPA status
- Near-miss / unsafe-condition reporting
- Training sessions and participation
- Work hours vs lost hours
- Executive attention alerts

### 2. Incident Intelligence

- Department injury classification stack
- 5 × 5 risk matrix
- Root-cause Pareto analysis with cumulative line
- Body-part injury Pareto
- Machine / line hotspots
- Department × month incident heatmap

### 3. Leading Indicators

- Near-miss source trend: HSE team vs shop floor
- Observation completion and pending actions
- Training sessions, hours, participants and man-hours
- Training category distribution
- Critical-topic coverage: fire, chemical, first aid, LOTO/permit, ergonomics and environment

### 4. Cost & Governance

- Monthly medical-cost trend
- Medical cost by department
- Work hours vs lost hours
- CAPA by department
- Open, closed and verified action status
- Target-date completeness
- Historical TF / TS safety trend
- Data completeness and reconciliation checks

## Interaction

- Hover over KPI cards, bars, donut items, heatmap cells and risk cells for exact values.
- Click chart elements to open supporting app records.
- Use view buttons or keyboard keys `1–4`.
- Use left/right arrow keys to change dashboard views.
- In presentation mode, press Space to start or pause automatic 18-second view rotation.
- `Ctrl+F` enters presentation/fullscreen mode through the existing app shortcut.
- `Esc` exits presentation mode. When a detail modal is open, Esc closes the modal first.
- Export Summary downloads a management JSON summary.
- Print / PDF opens the operating-system print dialog.

## Data-quality controls

The dashboard flags rather than hides incomplete information. Current source review found:

- CAPA target dates are missing, so overdue performance cannot yet be trusted.
- At least one training row has missing training hours and one has a missing topic.
- Working-hour summaries do not include employee count or days worked.
- Accident lost hours and working-hour summary lost hours differ slightly and require reconciliation.
- Department medical totals do not cover the full monthly medical total, so both totals are shown as separate analysis sources.

The Data Quality percentage is an internal required-field completeness score. It is not an external audit or certification rating.

## Files added or updated

- `src/pages/display/DisplayHSE.jsx`
- `src/services/hseExecutiveAnalytics.js`
- `docs/HSE_V0.3_EXECUTIVE_COMMAND_CENTER.md`
- App version labels updated to V0.3.0

## Acceptance test

1. Run `npm run build`.
2. Run `npm run dev`.
3. Login and open Display → HSE.
4. Test all four dashboard views.
5. Test year, period and department filters.
6. Hover and click chart elements.
7. Test `Ctrl+F`, arrow keys, Space and `Esc`.
8. Test Export Summary and Print / PDF.
9. Confirm Display → ESG and all data-entry pages remain unchanged.
