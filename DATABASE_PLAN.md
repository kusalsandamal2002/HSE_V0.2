# Temporary Database Plan

Current temporary DB key: `hse_v0_2_temp_database`

## Tables

### accidents
Professional accident / incident data including:
- caseId
- incidentCategory
- department
- accidentDate
- employeeName
- accidentType
- injuryType
- riskScore
- riskLevel
- rootCauseCategory
- correctiveAction
- actionOwner
- targetDate
- caStatus

### trainings
Training Excel structure plus professional fields:
- trainingId
- trainingDate
- trainingTopic
- trainingCategory
- trainingHours
- participantCount
- totalManHours
- trainerName
- department
- effectivenessCheck

### esgMetrics
Normalized ESG structure:
- metricId
- metricCategory
- metricName
- year
- period
- value
- unit
- targetValue
- targetStatus
- dataSource
- owner

## Future Database Replacement

Keep UI pages connected to a service layer. Later replace `src/services/tempDb.js` with SQLite / final database adapter.
