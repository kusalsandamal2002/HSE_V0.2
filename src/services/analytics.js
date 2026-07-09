export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const EXCEL_CHART_COVERAGE = [
  { group: 'Accident', title: 'Accident Root Causes Analysis', source: 'Root causes sheet', appSource: 'Accident Entry → Root Cause Category', target: 'accident-records' },
  { group: 'Accident', title: 'Department-wise accident summary', source: 'Accidents sheet', appSource: 'Accident Entry → Department, Accident Type, Lost Hours', target: 'accident-records' },
  { group: 'Accident', title: 'Number of Accidents', source: 'Accidents sheet', appSource: 'Accident Entry → Accident Type', target: 'accident-records' },
  { group: 'Accident', title: 'Reported Near Misses / Unsafe Conditions Analysis', source: 'Accidents sheet', appSource: 'Accident Entry → Incident Category + CA Status', target: 'accident-records' },
  { group: 'Accident', title: 'Total Lost Time %', source: 'Accidents sheet', appSource: 'Accident Entry → Lost Time Hours + configured working hours', target: 'accident-records' },
  { group: 'Accident', title: 'Lost Hours vs Working Hours Analysis', source: 'Accidents sheet', appSource: 'Accident Entry → Lost Time Hours', target: 'accident-records' },
  { group: 'Accident', title: 'Summary of Medical Expenditures for Accidents', source: 'Medical Expenses sheet', appSource: 'Accident Entry → Medical Expense LKR', target: 'accident-records' },
  { group: 'Accident', title: 'Department-wise Medical Expenditure', source: 'Medical Expenses sheet', appSource: 'Accident Entry → Department + Medical Expense LKR', target: 'accident-records' },
  { group: 'Accident', title: 'Department monthly charts: Maintenance, Mold, Production, QC, R&T, Stores RM, Stores FG', source: 'Accidents sheet', appSource: 'Accident Entry → Department monthly summaries', target: 'accident-records' },
  { group: 'ESG', title: 'Reduction of GHG Emission', source: 'ESG Matrics sheet', appSource: 'ESG Metrics Entry → GHG Emission', target: 'esg-records' },
  { group: 'ESG', title: 'Scrapped Flash Waste Reduction', source: 'ESG Matrics sheet', appSource: 'ESG Metrics Entry → Scrapped Flash Waste Reduction', target: 'esg-records' },
  { group: 'ESG', title: 'Waste Recycling 90%', source: 'ESG Matrics sheet', appSource: 'ESG Metrics Entry → Waste Recycling', target: 'esg-records' },
  { group: 'ESG', title: 'Noise Levels Analysis - Point A', source: 'ESG Matrics sheet', appSource: 'ESG Metrics Entry → Noise Level - Day / Night', target: 'esg-records' },
  { group: 'ESG', title: 'TF Total Fatalities', source: 'ESG Matrics sheet', appSource: 'ESG Metrics Entry → Total Fatalities', target: 'esg-records' },
  { group: 'ESG', title: 'TRC / Total Recordable Cases', source: 'ESG Matrics sheet', appSource: 'ESG Metrics Entry → Total Recordable Cases', target: 'esg-records' },
  { group: 'ESG', title: 'Employee Concern Categories', source: 'ESG Matrics sheet', appSource: 'ESG Metrics Entry → Employee Concerns', target: 'esg-records' },
  { group: 'Training', title: 'Training Hours / Participants Trend', source: 'Training sheet', appSource: 'Training Entry → Hours + Participants', target: 'training-records' }
];

const number = (value) => {
  const parsed = Number(value || 0);
  return Number.isFinite(parsed) ? parsed : 0;
};

const normal = (value) => String(value || '').trim().toLowerCase();

export function monthLabelFromDate(dateValue) {
  if (!dateValue) return 'Unknown';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) {
    const text = String(dateValue);
    const found = MONTHS.find((month) => text.toLowerCase().includes(month.toLowerCase()));
    return found || 'Unknown';
  }
  return MONTHS[parsed.getMonth()];
}

export function yearFromDate(dateValue) {
  if (!dateValue) return String(new Date().getFullYear());
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) {
    const year = String(dateValue).match(/20\d{2}/)?.[0];
    return year || String(new Date().getFullYear());
  }
  return String(parsed.getFullYear());
}

export function displayNumber(value, decimals = 0) {
  const n = number(value);
  if (decimals > 0) return n.toFixed(decimals);
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(n);
}

export function isFirstAid(record) {
  const text = `${record.accidentType || ''} ${record.treatmentLevel || ''} ${record.recordability || ''}`.toLowerCase();
  return text.includes('first aid');
}

export function isMedical(record) {
  const text = `${record.accidentType || ''} ${record.treatmentLevel || ''} ${record.recordability || ''}`.toLowerCase();
  return text.includes('medical') || text.includes('hospital');
}

export function isReportable(record) {
  const text = `${record.accidentType || ''} ${record.recordability || ''}`.toLowerCase();
  return text.includes('reportable');
}

export function accidentInjurySummary(accidents) {
  const data = [
    { label: 'First Aid Injuries', value: accidents.filter(isFirstAid).length },
    { label: 'Medical Injuries', value: accidents.filter(isMedical).length },
    { label: 'Reportable Injuries', value: accidents.filter(isReportable).length }
  ];
  const total = data.reduce((sum, item) => sum + item.value, 0);
  if (total === 0 && accidents.length) return [{ label: 'Total Accident Records', value: accidents.length }];
  return data;
}

export function departmentAccidentSummary(accidents) {
  const map = new Map();
  accidents.forEach((record) => {
    const department = record.department || 'Unknown';
    if (!map.has(department)) map.set(department, { label: department, firstAid: 0, medical: 0, reportable: 0, lostHours: 0, total: 0 });
    const row = map.get(department);
    row.total += 1;
    row.lostHours += number(record.lostTimeHours);
    if (isFirstAid(record)) row.firstAid += 1;
    if (isMedical(record)) row.medical += 1;
    if (isReportable(record)) row.reportable += 1;
  });
  return Array.from(map.values()).sort((a, b) => b.total - a.total || b.lostHours - a.lostHours);
}

export function rootCauseSummary(accidents) {
  return Object.entries(accidents.reduce((acc, record) => {
    const key = record.rootCauseCategory || 'Unknown';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {})).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

export function monthlyAccidentSummary(accidents, department = 'All') {
  const rows = MONTHS.map((month) => ({ label: month, firstAid: 0, medical: 0, reportable: 0, lostHours: 0, total: 0 }));
  accidents
    .filter((record) => department === 'All' || normal(record.department) === normal(department))
    .forEach((record) => {
      const month = monthLabelFromDate(record.accidentDate);
      const row = rows.find((item) => item.label === month);
      if (!row) return;
      row.total += 1;
      row.lostHours += number(record.lostTimeHours);
      if (isFirstAid(record)) row.firstAid += 1;
      if (isMedical(record)) row.medical += 1;
      if (isReportable(record)) row.reportable += 1;
    });
  return rows;
}

export function nearMissUnsafeSummary(accidents) {
  const rows = MONTHS.map((month) => ({ label: month, hseTeam: 0, shopFloor: 0, completed: 0, pending: 0, total: 0 }));
  accidents
    .filter((record) => ['near miss', 'unsafe condition'].includes(normal(record.incidentCategory)) || ['near miss', 'unsafe condition'].includes(normal(record.accidentType)))
    .forEach((record) => {
      const row = rows.find((item) => item.label === monthLabelFromDate(record.accidentDate));
      if (!row) return;
      row.total += 1;
      const reporterText = normal(`${record.reporterName || ''} ${record.department || ''}`);
      if (reporterText.includes('hse')) row.hseTeam += 1;
      else row.shopFloor += 1;
      if (['completed', 'verified'].includes(normal(record.caStatus))) row.completed += 1;
      else row.pending += 1;
    });
  return rows;
}

export function lostVsWorkingSummary(accidents, monthlyWorkingHours = 70000) {
  const rows = MONTHS.map((month) => ({ label: month, workingHours: monthlyWorkingHours, lostHours: 0, lostPercent: 0 }));
  accidents.forEach((record) => {
    const row = rows.find((item) => item.label === monthLabelFromDate(record.accidentDate));
    if (!row) return;
    row.lostHours += number(record.lostTimeHours);
  });
  rows.forEach((row) => {
    row.lostPercent = row.workingHours ? (row.lostHours / row.workingHours) * 100 : 0;
  });
  return rows;
}

export function medicalExpenseByMonth(accidents) {
  const rows = MONTHS.map((month) => ({ label: month, amount: 0 }));
  accidents.forEach((record) => {
    const row = rows.find((item) => item.label === monthLabelFromDate(record.accidentDate));
    if (!row) return;
    row.amount += number(record.medicalExpenseAmount);
  });
  return rows;
}

export function medicalExpenseByDepartment(accidents) {
  const map = new Map();
  accidents.forEach((record) => {
    const amount = number(record.medicalExpenseAmount);
    if (!amount) return;
    const department = record.department || 'Unknown';
    map.set(department, (map.get(department) || 0) + amount);
  });
  return Array.from(map, ([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

export function trainingByMonth(trainings) {
  const rows = MONTHS.map((month) => ({ label: month, hours: 0, participants: 0, sessions: 0 }));
  trainings.forEach((record) => {
    const row = rows.find((item) => item.label === monthLabelFromDate(record.trainingDate));
    if (!row) return;
    row.hours += number(record.trainingHours);
    row.participants += number(record.participantCount);
    row.sessions += 1;
  });
  return rows;
}

export function trainingByCategory(trainings) {
  const map = new Map();
  trainings.forEach((record) => {
    const label = record.trainingCategory || 'Unknown';
    const row = map.get(label) || { label, hours: 0, participants: 0, sessions: 0 };
    row.hours += number(record.trainingHours);
    row.participants += number(record.participantCount);
    row.sessions += 1;
    map.set(label, row);
  });
  return Array.from(map.values()).sort((a, b) => b.hours - a.hours || b.sessions - a.sessions);
}

export function esgMetricTrend(records, metricName) {
  return records
    .filter((record) => normal(record.metricName) === normal(metricName))
    .map((record) => ({
      label: record.period === 'Annual' ? String(record.year || '-') : `${record.period || ''} ${record.year || ''}`.trim(),
      value: number(record.value),
      target: number(record.targetValue),
      standard: number(record.standardValue),
      unit: record.unit || '',
      year: number(record.year)
    }))
    .sort((a, b) => a.year - b.year || a.label.localeCompare(b.label));
}

export function noiseTrend(records) {
  const day = esgMetricTrend(records, 'Noise Level - Day');
  const night = esgMetricTrend(records, 'Noise Level - Night');
  const labels = Array.from(new Set([...day.map((r) => r.label), ...night.map((r) => r.label)]));
  return labels.map((label) => {
    const d = day.find((r) => r.label === label);
    const n = night.find((r) => r.label === label);
    return {
      label,
      day: d?.value || 0,
      dayStandard: d?.standard || d?.target || 55,
      night: n?.value || 0,
      nightStandard: n?.standard || n?.target || 45
    };
  });
}

export function employeeConcernSummary(records) {
  const selected = records.filter((record) => normal(record.metricName).includes('employee concern') || normal(record.metricName).includes('improvement'));
  const map = new Map();
  selected.forEach((record) => {
    const label = record.department || record.location || record.metricName || 'Concern';
    map.set(label, (map.get(label) || 0) + number(record.value));
  });
  return Array.from(map, ([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

export function esgLatestValue(records, metricName) {
  const rows = esgMetricTrend(records, metricName);
  return rows.length ? rows[rows.length - 1] : null;
}

export function actionSummary(accidents) {
  const open = accidents.filter((item) => ['Open', 'In Progress', 'Overdue'].includes(item.caStatus)).length;
  const completed = accidents.filter((item) => ['Completed', 'Verified'].includes(item.caStatus)).length;
  const pendingVerification = accidents.filter((item) => ['Pending', 'Rejected'].includes(item.verificationStatus)).length;
  return { open, completed, pendingVerification };
}
