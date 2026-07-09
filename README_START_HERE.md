# HSE V0.2.4 Full Chart Dashboard Update

This update adds full Excel chart coverage to Analytics Hub, HSE Dashboard and ESG Dashboard. See `CHART_COVERAGE.md` for mapped charts.

# HSE V0.2.1 Full Update

Professional HSE desktop app build package for VS Code.

## Included

- Electron + React desktop app
- Temporary local database using browser localStorage
- Accident Entry professional rebuild
- Training Entry professional rebuild
- ESG Metrics Entry professional rebuild
- Analytics Hub dashboard
- HSE Dashboard
- ESG Dashboard
- Accident / Training / ESG records pages
- CSV / JSON export
- Settings and backup/reset controls

## Run in VS Code

```powershell
cd "C:\Users\kusal\OneDrive\Desktop\HSE V0.2"
npm install
npm run dev
```

## Build setup installer later

```powershell
npm run dist
```

Installer output:

```text
C:\Users\kusal\OneDrive\Desktop\HSE V0.2\release
```

## Important

This version uses a temporary local database. It is good for development and UI testing. Later the database service layer in `src/services/tempDb.js` can be replaced with SQLite or your final database without rebuilding every page.


## V0.2.3 Compact Sidebar Update

- Sidebar width reduced to a more professional compact size.
- Navigation spacing, brand block, and Temporary DB card compacted.
- Existing local temporary database records are not deleted by this update.
