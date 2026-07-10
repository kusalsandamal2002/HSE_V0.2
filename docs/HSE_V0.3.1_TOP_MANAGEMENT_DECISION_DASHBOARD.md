# HSE V0.3.1 — Top-Management Decision Dashboard

## Purpose
This release converts the HSE Executive Command Center into a decision-grade management dashboard. It avoids inventing missing data and separates official HSE indicators from internal management indices.

## Verified values from the supplied 2026 backup

| Indicator | Verified value |
|---|---:|
| Accident cases | 13 |
| First Aid | 2 |
| Medical Treatment | 11 |
| Recordable cases | 0 |
| Approved LTI cases | 0 |
| Lost hours | 12.75 |
| Working hours | 348,080 |
| TRIR / 1M hours | 0.00 |
| LTIFR / 1M hours | 0.00 |
| All-incident rate / 1M hours | 37.35 |
| Observations reported | 148 |
| Observation completed | 103 |
| Observation pending | 33 |
| Observation status unclassified | 12 |
| All-report observation closure | 69.6% |
| Classified-only closure | 75.7% |
| Open incident CAPA | 7 |
| Closed incident CAPA | 6 |
| Near-miss monthly summary action rows excluded from CAPA | 5 |
| Medical cost | LKR 255,620 |
| Medical cost allocated by department | LKR 142,040 |
| Medical cost unallocated | LKR 113,580 |

## Calculation controls

- LTI is counted only from an explicit approved LTI classification. Lost hours alone do not create an LTI.
- Incident CAPA is separated from monthly near-miss summary rows.
- Observation closure is shown both against all reports and against classified actions.
- Department TRIR, LTIFR and lost-hour rates show `N/A` until department-specific exposure hours exist.
- Medical cost totals are reconciled against department allocation.
- Risk uses one standard 5×5 matrix: Low 1–4, Medium 5–9, High 10–16, Critical 17–25.
- Original inconsistent risk labels are preserved as `legacyRiskLevel`; current reporting uses the calculated standard level.
- Full-Year selections are labelled YTD when the source data is incomplete.
- Different source cut-off dates are shown in the dashboard.
- Internal hotspot and control indices are explicitly labelled as internal, not external certification scores.
- Annual management targets are optional and entered in Company Settings. Missing targets are shown as not configured.

## Data-entry controls added

- Accident Entry: explicit LTI classification and days-away validation.
- Near Miss / Unsafe Entry: mandatory ownership, due date and evidence controls according to status.
- Working Hours Entry: department, employee count and days-worked validation.
- Corrective Action Entry: closure/verification evidence validation.
- Company Settings: annual HSE management target fields.

## Version
HSE V0.3.1
