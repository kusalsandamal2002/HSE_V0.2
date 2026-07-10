# HSE V0.3.2 — Decision Dashboard Completion Guide

## Purpose
This release completes the software workflow required to take the HSE Executive Command Center to full top-management decision readiness without inventing factory-approved data.

## Main Improvements
- HSE Data Completion Center for approved targets and missing governance data.
- YTD period is the default for partial-year data.
- Header clipping and version display fixed.
- Medical cost allocation reconciles from accident case-level expenses when the case total matches the company monthly total.
- Observation summary rows explicitly retain unclassified/status-unassigned values.
- Standard 5×5 accident risk migration.
- Viewer role is read-only for HSE/ESG display pages.
- Basic audit log for create, update, delete, and settings changes.
- HSE V0.3.2 version synchronized in app, package, and Electron title.

## Data Completion Center
Open:

Admin → Data Completion Center

Complete these items:
1. Approved annual HSE targets.
2. Open incident CAPA owners and target dates.
3. Observation status reconciliation.
4. Employee count and days worked for exposure records.
5. Missing training duration.
6. Case-reconciled department medical allocation.
7. Legacy risk-level normalization.

## Important Rule
The application does not automatically invent:
- Management targets
- CAPA due dates
- Department working hours
- Training duration
- Observation closure status

The optional legacy CAPA SLA tool only generates dates after an administrator enters an approved number of days and confirms the operation.
