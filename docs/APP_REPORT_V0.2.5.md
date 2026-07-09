# HSE V0.2.5 - Application Full Report

## Project Name
HSE V0.2.5

## Company
LAUGFS Corporation (Rubber) Limited  
Factory: Miriswaththa, Millewa, Horana, Sri Lanka

## Application Type
Windows desktop application built with Electron + React + Vite.

## Main Purpose
This application is designed to replace manual Excel-based HSE and ESG tracking with a desktop-based management system for factory use.

## Current Major Modules

### 1. Authentication
- Login page
- Admin/user based access
- User role and permission structure

### 2. Main Dashboards
- Analytics Hub
- HSE Dashboard
- ESG Dashboard
- Display HSE
- Display ESG

### 3. Display Dashboards
Display dashboards are designed for management review / TV screen / presentation use.

#### Display HSE
Current status: working and accepted as the main pro-level HSE Master Dashboard.

Features:
- Full HSE Master Dashboard
- KPI cards
- Incident performance
- Department hotspots
- Corrective action control
- Injury and root cause intelligence
- Cost and downtime
- Work hours vs lost hours
- Latest incident/control index
- Hover detail support
- Presentation-style dark UI
- Ctrl + F fullscreen support
- Esc exit fullscreen support

#### Display ESG
Current status: working.
Features:
- ESG Master Dashboard
- ESG KPI cards
- GHG, waste, noise, TF/TS and stakeholder concern tracking
- Presentation-style dark UI

### 4. Data Entry Modules
- Accident Entry
- Training Entry
- ESG Metrics Entry
- Corrective Action Entry
- Near Miss / Unsafe Entry
- Working Hours Entry
- Medical Expense Entry

### 5. Records Modules
- Accident Records
- Training Records
- ESG Records
- Corrective Action Records
- Near Miss / Unsafe Records
- Working Hours Records
- Medical Expense Records

### 6. Data Source
The app currently uses localStorage/temp database service for local PC operation.

Excel data from the original working files was converted into seed data so the user does not need to import Excel files manually.

Seeded source categories:
- Accident summary data
- Training data
- ESG metrics data
- Corrective actions
- Near miss / unsafe records
- Working hours
- Medical expenses

### 7. Settings / Admin Functions
- Export full backup
- Restore backup JSON
- Reload Excel seed data
- Reset operational data without deleting users

## Keyboard Shortcuts

| Shortcut | Function |
|---|---|
| Ctrl + F | Fullscreen / presentation mode |
| Esc | Exit fullscreen |
| Backspace | Previous page, except while typing |
| Alt + Left | Previous page |
| Ctrl + L | Logout |
| Ctrl + 1 | Analytics Hub |
| Ctrl + 2 | Display HSE |
| Ctrl + 3 | Display ESG |
| Ctrl + 4 | Accident Entry |
| Ctrl + 5 | ESG Metrics Entry |

## Important Files

| File | Purpose |
|---|---|
| src/App.jsx | Main routing, layout, login state and shortcuts |
| src/pages/display/DisplayHSE.jsx | HSE Master Dashboard |
| src/pages/display/DisplayESG.jsx | ESG Master Dashboard |
| src/services/tempDb.js | Local database/localStorage service |
| src/services/dashboardCalcService.js | Dashboard calculation service |
| src/data/excelSeedData.js | Converted Excel seed data |
| src/services/authService.js | Authentication and users |
| src/styles.css | Main UI styling |

## Current Stable Status

- App can run locally on one PC.
- Display HSE dashboard is working and visually accepted.
- Display ESG dashboard is working.
- Excel seed data is connected to app data.
- Dashboard values are generated from app data.
- Backup/restore functions are included.
- Factory-ready modules have been started.

## Known Improvement Areas

These are not blockers, but should be improved in next versions:

1. Replace localStorage with a stronger local database such as SQLite.
2. Add PDF report export.
3. Add Excel export for records.
4. Add audit log for edits/deletes.
5. Add better form validation for every entry page.
6. Add user activity history.
7. Add monthly management report generator.
8. Add automatic backup schedule.
9. Add installation build with branded installer.
10. Add role-based page locking/testing for each user type.

## Development Notes

Do not commit:
- node_modules
- dist
- release
- backup folders
- raw Excel files with sensitive company data
- temporary debug ZIP files

## Version
Current working version: HSE V0.2.5
