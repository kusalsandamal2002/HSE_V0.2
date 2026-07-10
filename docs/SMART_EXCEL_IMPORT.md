# Smart Excel Import Engine

## Supported source profiles

### Accident Summary workbook
- Detailed accidents from the `Data` sheet
- Corrective actions from the `CA` column
- Monthly and department medical expenditure from `Medical Expenses`
- Summary reconciliation against the `Accidents` sheet
- Root cause summaries are used for reconciliation; detailed accident rows remain the source of truth

### Training workbook
- Date
- Training topic
- Duration converted to decimal hours
- Number of participants
- Automatic category and type classification
- Missing topic or duration is marked `Review Required` and excluded by default

### ESG Metrics workbook
- GHG emission intensity
- Scrapped flash waste
- Waste recycling
- Day and night noise values and standards
- Historical TF fatalities
- Historical TS recordable cases
- Stakeholder concern categories and aggregate total

## Accuracy and safety design

- Exact source-template parsers
- Semantic header similarity scoring
- Workbook fingerprint detection
- Approved mapping memory
- Data type and value validation
- Preview before import
- Review-required rows excluded by default
- Duplicate-safe natural keys
- Upsert instead of blind append
- Empty Excel cells do not erase manually completed application fields
- Import history and one-click rollback
- Source file, sheet and row traceability on every imported record

## Important limitation

No import system can honestly guarantee 100% accuracy for every future spreadsheet layout. This engine is deterministic for the reviewed LAUGFS templates. Changed or unknown layouts are confidence-scored and blocked when the mapping is not safe.
