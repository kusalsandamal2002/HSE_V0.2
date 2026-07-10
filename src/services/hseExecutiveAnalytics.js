export const HSE_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const safe = (value) => Array.isArray(value) ? value : [];
const txt = (value) => value == null ? '' : String(typeof value === 'object' ? (value.name || value.label || value.title || value.value || '') : value).trim();
const num = (value) => {
  if (value == null || value === '') return 0;
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  const parsed = Number(String(value).replace(/,/g, '').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(parsed) ? parsed : 0;
};
const pick = (row, keys, fallback = '') => {
  for (const key of keys) {
    const value = row?.[key];
    if (value !== undefined && value !== null && value !== '') return value;
  }
  return fallback;
};
const lowerJoined = (row, keys) => keys.map((key) => txt(row?.[key]).toLowerCase()).join(' ');
const includesAny = (row, keys, terms) => {
  const source = lowerJoined(row, keys);
  return terms.some((term) => source.includes(term));
};
const sum = (rows, keys) => safe(rows).reduce((total, row) => total + num(pick(row, keys, 0)), 0);

export const compactNumber = (value, digits = 1) => {
  const v = num(value);
  if (Math.abs(v) >= 1_000_000) return `${(v / 1_000_000).toFixed(digits).replace(/\.0$/, '')}M`;
  if (Math.abs(v) >= 1_000) return `${(v / 1_000).toFixed(digits).replace(/\.0$/, '')}K`;
  return Number.isInteger(v) ? String(v) : v.toFixed(digits).replace(/\.0$/, '');
};
export const formatMoney = (value, compact = false) => compact ? `LKR ${compactNumber(value)}` : `LKR ${Math.round(num(value)).toLocaleString()}`;
export const fixed = (value, digits = 1) => value == null || Number.isNaN(Number(value)) ? 'N/A' : num(value).toFixed(digits);

export function standardRiskLevel(score) {
  const value = num(score);
  if (value >= 17) return 'Critical';
  if (value >= 10) return 'High';
  if (value >= 5) return 'Medium';
  if (value >= 1) return 'Low';
  return 'Not Rated';
}

function recordYear(row, dateKeys = []) {
  const direct = Number.parseInt(txt(pick(row, ['year', 'periodYear'], '')), 10);
  if (Number.isFinite(direct) && direct >= 1900 && direct <= 2200) return direct;
  const raw = pick(row, dateKeys, '');
  const date = raw ? new Date(raw) : null;
  return date && !Number.isNaN(date.getTime()) ? date.getFullYear() : 0;
}

function recordMonth(row, dateKeys = []) {
  const direct = Number.parseInt(txt(pick(row, ['month', 'periodMonth'], '')), 10);
  if (Number.isFinite(direct) && direct >= 1 && direct <= 12) return direct;
  const name = txt(pick(row, ['monthName', 'period'], '')).slice(0, 3).toLowerCase();
  const nameIndex = HSE_MONTHS.findIndex((month) => month.toLowerCase() === name);
  if (nameIndex >= 0) return nameIndex + 1;
  const raw = pick(row, dateKeys, '');
  const date = raw ? new Date(raw) : null;
  return date && !Number.isNaN(date.getTime()) ? date.getMonth() + 1 : 0;
}

function recordDate(row, dateKeys = []) {
  const raw = pick(row, dateKeys, '');
  if (raw) {
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  const year = recordYear(row, dateKeys);
  const month = recordMonth(row, dateKeys);
  return year && month ? new Date(year, month, 0) : null;
}

function periodMonths(period) {
  if (!period || period === 'YTD' || period === 'Full Year' || period === 'All') return null;
  if (period === 'Q1') return [1, 2, 3];
  if (period === 'Q2') return [4, 5, 6];
  if (period === 'Q3') return [7, 8, 9];
  if (period === 'Q4') return [10, 11, 12];
  const index = HSE_MONTHS.findIndex((month) => month === period);
  return index >= 0 ? [index + 1] : null;
}

function isGlobalDepartment(value) {
  const department = txt(value).toLowerCase();
  return !department || ['all departments', 'all', 'company', 'company-wide', 'global'].includes(department);
}

function filterRows(rows, filters, dateKeys, options = {}) {
  const months = periodMonths(filters.period);
  return safe(rows).filter((row) => {
    const year = recordYear(row, dateKeys);
    const month = recordMonth(row, dateKeys);
    const department = txt(pick(row, ['department', 'dept'], ''));
    const yearOk = filters.year === 'All' || !filters.year || year === Number(filters.year);
    const monthOk = !months || months.includes(month);
    let deptOk = true;
    if (filters.department && filters.department !== 'All Departments') {
      const exact = department === filters.department;
      const global = isGlobalDepartment(department);
      deptOk = exact || (Boolean(options.includeGlobalDepartment) && global);
    }
    return yearOk && monthOk && deptOk;
  });
}

function exactDepartmentRows(rows, filters, dateKeys) {
  if (!filters.department || filters.department === 'All Departments') return filterRows(rows, filters, dateKeys);
  return filterRows(rows, filters, dateKeys).filter((row) => txt(pick(row, ['department', 'dept'], '')) === filters.department);
}

function isFirstAid(row) {
  return includesAny(row, ['accidentType', 'treatmentLevel', 'incidentType', 'classification'], ['first aid', 'first-aid', 'firstaid', '1st aid']);
}
function isRecordable(row) {
  const source = lowerJoined(row, ['recordability', 'classification', 'accidentType', 'incidentType']);
  if (source.includes('non-recordable') || source.includes('non recordable') || source.includes('not recordable')) return false;
  return source.includes('recordable') || source.includes('reportable');
}
function isMedical(row) {
  return !isRecordable(row) && includesAny(row, ['accidentType', 'treatmentLevel', 'incidentType', 'classification'], ['medical', 'mtc', 'treatment']);
}
function explicitBoolean(value) {
  if (typeof value === 'boolean') return value;
  const source = txt(value).toLowerCase();
  return ['yes', 'true', '1', 'lti', 'lost time injury'].includes(source);
}
function isApprovedLti(row) {
  if (explicitBoolean(pick(row, ['isLti', 'lostTimeCase', 'lti'], false))) return true;
  const classification = lowerJoined(row, ['lostTimeClassification', 'classification', 'caseClassification', 'recordability']);
  const explicit = classification.includes('lost time injury') || /\blti\b/.test(classification) || classification.includes('days away case');
  const nonRecordable = classification.includes('non-recordable') || classification.includes('non recordable');
  return explicit && !nonRecordable;
}
function lostHours(row) {
  return num(pick(row, ['lostHours', 'lostTimeHours', 'lostTime', 'lost_hours'], 0));
}
function caseMedicalCost(row) {
  return num(pick(row, ['medicalExpense', 'medicalExpenseAmount', 'medicalExpenseLKR', 'medicalExpenseLkr', 'medicalCost', 'expense'], 0));
}
function isClosed(row) {
  return includesAny(row, ['status', 'caStatus', 'verificationStatus'], ['closed', 'completed', 'verified']);
}
function isObservationAggregateAction(row) {
  const source = txt(pick(row, ['sourceModule'], '')).toLowerCase();
  const id = txt(pick(row, ['sourceRecordId', 'caseId', 'actionId'], '')).toLowerCase();
  const description = txt(pick(row, ['actionDescription'], '')).toLowerCase();
  const remarks = txt(pick(row, ['remarks'], '')).toLowerCase();
  return source.includes('near miss') && (id.startsWith('nm-') || id.startsWith('nma-')) && (description.includes('reported near miss') || remarks.includes('hse team'));
}

function observationValues(row) {
  const hasSummary = ['totalReported', 'nearMissCount', 'unsafeConditionCount', 'completed', 'pending', 'hseTeamCount', 'shopFloorCount']
    .some((key) => row?.[key] !== undefined && row?.[key] !== null && row?.[key] !== '');
  if (hasSummary) {
    const reported = num(pick(row, ['totalReported'], 0)) || num(pick(row, ['nearMissCount'], 0)) + num(pick(row, ['unsafeConditionCount'], 0)) || 1;
    const completed = num(pick(row, ['completed'], 0));
    const pending = num(pick(row, ['pending'], 0));
    return { reported, completed, pending, unclassified: Math.max(0, reported - completed - pending) };
  }
  const status = lowerJoined(row, ['status', 'caStatus', 'verificationStatus']);
  const completed = ['closed', 'completed', 'verified'].some((term) => status.includes(term)) ? 1 : 0;
  const pending = !completed && ['open', 'in progress', 'overdue', 'pending'].some((term) => status.includes(term)) ? 1 : 0;
  return { reported: 1, completed, pending, unclassified: completed || pending ? 0 : 1 };
}

function groupRecords(rows, labelKeys, valueFn = () => 1, fallback = 'Unknown') {
  const map = new Map();
  safe(rows).forEach((row) => {
    const name = txt(pick(row, labelKeys, fallback)) || fallback;
    if (!map.has(name)) map.set(name, { name, value: 0, records: [] });
    const item = map.get(name);
    item.value += num(valueFn(row));
    item.records.push(row);
  });
  return [...map.values()].sort((a, b) => b.value - a.value);
}

function monthlySeries(rows, dateKeys, valueFn = () => 1) {
  const result = HSE_MONTHS.map((name, index) => ({ name, month: index + 1, value: 0, records: [] }));
  safe(rows).forEach((row) => {
    const month = recordMonth(row, dateKeys);
    if (month < 1 || month > 12) return;
    result[month - 1].value += num(valueFn(row));
    result[month - 1].records.push(row);
  });
  return result;
}

function calculatedRiskScore(row) {
  const direct = num(pick(row, ['riskScore'], 0));
  if (direct > 0) return direct;
  return num(pick(row, ['severity'], 0)) * num(pick(row, ['likelihood'], 0));
}

function stackedDepartmentSummary(accidents, departmentMedicalTotals = []) {
  const map = new Map();
  safe(accidents).forEach((row) => {
    const name = txt(pick(row, ['department', 'dept'], 'Unknown')) || 'Unknown';
    if (!map.has(name)) map.set(name, { name, firstAid: 0, medical: 0, recordable: 0, other: 0, total: 0, ltiCases: 0, lostHours: 0, medicalCost: 0, records: [] });
    const item = map.get(name);
    item.total += 1;
    if (isRecordable(row)) item.recordable += 1;
    else if (isFirstAid(row)) item.firstAid += 1;
    else if (isMedical(row)) item.medical += 1;
    else item.other += 1;
    if (isApprovedLti(row)) item.ltiCases += 1;
    item.lostHours += lostHours(row);
    item.medicalCost += caseMedicalCost(row);
    item.records.push(row);
  });
  safe(departmentMedicalTotals).forEach((row) => {
    const name = txt(pick(row, ['department', 'dept'], ''));
    if (!name) return;
    if (!map.has(name)) map.set(name, { name, firstAid: 0, medical: 0, recordable: 0, other: 0, total: 0, ltiCases: 0, lostHours: 0, medicalCost: 0, records: [] });
    map.get(name).medicalCost = num(pick(row, ['amountLkr', 'amountLKR', 'amount', 'medicalExpenseAmount'], 0));
  });
  return [...map.values()].map((item) => ({
    ...item,
    internalRiskIndex: item.total * 10 + item.ltiCases * 25 + item.lostHours * 3 + item.recordable * 20,
  })).sort((a, b) => b.internalRiskIndex - a.internalRiskIndex);
}

function pareto(rows, labelKeys, valueFn = () => 1, fallback = 'Unknown') {
  const groups = groupRecords(rows, labelKeys, valueFn, fallback).filter((item) => item.value > 0);
  const total = groups.reduce((sumValue, item) => sumValue + item.value, 0);
  let running = 0;
  return groups.map((item, index) => {
    running += item.value;
    return { ...item, rank: index + 1, share: total ? item.value / total * 100 : 0, cumulative: total ? running / total * 100 : 0 };
  });
}

function trainingCategory(topic, existing) {
  if (txt(existing) && txt(existing).toLowerCase() !== 'general hse') return txt(existing);
  const source = txt(topic).toLowerCase();
  if (source.includes('fire') || source.includes('emergency') || source.includes('drill')) return 'Fire & Emergency';
  if (source.includes('chemical') || source.includes('spill') || source.includes('sds')) return 'Chemical / Spill Control';
  if (source.includes('first aid')) return 'First Aid';
  if (source.includes('loto') || source.includes('hot work') || source.includes('confined') || source.includes('work at height')) return 'Permit / Critical Safety';
  if (source.includes('ergonomic') || source.includes('material handling') || source.includes('forklift')) return 'Ergonomics / Material Handling';
  if (source.includes('iso 14001') || source.includes('waste') || source.includes('ghg')) return 'Environment / ISO 14001';
  return txt(existing) || 'General HSE';
}

function buildRiskMatrix(accidents) {
  const cells = [];
  for (let severity = 1; severity <= 5; severity += 1) {
    for (let likelihood = 1; likelihood <= 5; likelihood += 1) {
      const records = safe(accidents).filter((row) => num(pick(row, ['severity'], 0)) === severity && num(pick(row, ['likelihood'], 0)) === likelihood);
      cells.push({ severity, likelihood, score: severity * likelihood, level: standardRiskLevel(severity * likelihood), value: records.length, records });
    }
  }
  return cells;
}

function latestRows(rows, count = 6) {
  return [...safe(rows)].sort((a, b) => {
    const aDate = recordDate(a, ['incidentDate', 'accidentDate', 'date', 'createdAt'])?.getTime() || 0;
    const bDate = recordDate(b, ['incidentDate', 'accidentDate', 'date', 'createdAt'])?.getTime() || 0;
    return bDate - aDate;
  }).slice(0, count);
}

function numericHistoricalSafety(esgMetrics) {
  const map = new Map();
  safe(esgMetrics).forEach((row) => {
    const year = recordYear(row, []);
    if (!year) return;
    if (!map.has(year)) map.set(year, { year, tf: 0, ts: 0, records: [] });
    const item = map.get(year);
    const name = txt(row.metricName).toLowerCase();
    if (name.includes('fatalit')) item.tf += num(row.value);
    if (name.includes('recordable')) item.ts += num(row.value);
    item.records.push(row);
  });
  return [...map.values()].sort((a, b) => a.year - b.year);
}

function fieldCompleteness(rows, checks) {
  const total = safe(rows).length * checks.length;
  if (!total) return { score: 100, complete: 0, total: 0 };
  let complete = 0;
  safe(rows).forEach((row) => checks.forEach((check) => { if (check.test(row)) complete += 1; }));
  return { score: complete / total * 100, complete, total };
}

function latestDate(rows, keys) {
  return safe(rows).reduce((latest, row) => {
    const date = recordDate(row, keys);
    return date && (!latest || date > latest) ? date : latest;
  }, null);
}

function formatCoverageDate(date, monthOnly = false) {
  if (!date) return 'Not available';
  return monthOnly
    ? date.toLocaleDateString([], { month: 'short', year: 'numeric' })
    : date.toLocaleDateString([], { day: '2-digit', month: 'short', year: 'numeric' });
}

function buildCoverage({ accidents, trainings, nearMiss, workingHoursRows, medicalExpenseRows, filters }) {
  const incidentThrough = latestDate(accidents, ['incidentDate', 'accidentDate', 'date']);
  const trainingThrough = latestDate(trainings, ['trainingDate', 'date']);
  const observationThrough = latestDate(nearMiss, ['date']);
  const exposureThrough = latestDate(workingHoursRows, ['date']);
  const medicalThrough = latestDate(medicalExpenseRows, ['expenseDate', 'date']);
  const dates = [incidentThrough, trainingThrough, observationThrough, exposureThrough, medicalThrough].filter(Boolean);
  const overallThrough = dates.length ? new Date(Math.max(...dates.map((date) => date.getTime()))) : null;
  const selectedYear = Number(filters.year);
  const isCurrentOrPastYear = Number.isFinite(selectedYear);
  const maxMonth = dates.filter((date) => !selectedYear || date.getFullYear() === selectedYear).reduce((max, date) => Math.max(max, date.getMonth() + 1), 0);
  const partial = isCurrentOrPastYear && (filters.period === 'YTD' || filters.period === 'Full Year') && maxMonth > 0 && maxMonth < 12;
  const periodLabel = filters.year === 'All' ? 'All available data' : (filters.period === 'YTD' || partial) ? `YTD through ${formatCoverageDate(overallThrough)}` : filters.period;
  return {
    overallThrough,
    incidentThrough,
    trainingThrough,
    observationThrough,
    exposureThrough,
    medicalThrough,
    periodLabel,
    partial,
    summary: `Data through ${formatCoverageDate(overallThrough)} · Exposure through ${formatCoverageDate(exposureThrough, true)}`,
    rows: [
      { name: 'Incidents', value: formatCoverageDate(incidentThrough) },
      { name: 'Training', value: formatCoverageDate(trainingThrough) },
      { name: 'Observations', value: formatCoverageDate(observationThrough) },
      { name: 'Exposure hours', value: formatCoverageDate(exposureThrough, true) },
      { name: 'Medical cost', value: formatCoverageDate(medicalThrough, true) },
    ],
  };
}

function targetConfig(db, selectedYear) {
  const raw = db?.settings?.hseTargets || {};
  const targetYear = Number(raw.year || selectedYear || new Date().getFullYear());
  if (selectedYear !== 'All' && Number(selectedYear) !== targetYear) return { configured: false, year: targetYear };
  const values = {
    trir: raw.trir === '' || raw.trir == null ? null : num(raw.trir),
    ltifr: raw.ltifr === '' || raw.ltifr == null ? null : num(raw.ltifr),
    lostHours: raw.lostHours === '' || raw.lostHours == null ? null : num(raw.lostHours),
    observationClosure: raw.observationClosure === '' || raw.observationClosure == null ? null : num(raw.observationClosure),
    trainingHours: raw.trainingHours === '' || raw.trainingHours == null ? null : num(raw.trainingHours),
    openCapa: raw.openCapa === '' || raw.openCapa == null ? null : num(raw.openCapa),
    medicalCost: raw.medicalCost === '' || raw.medicalCost == null ? null : num(raw.medicalCost),
  };
  return { ...values, year: targetYear, configured: Object.values(values).some((value) => value != null) };
}

function targetEvaluation(name, actual, target, direction, formatter = (value) => fixed(value, 1)) {
  if (target == null || actual == null) return { name, actual, target, status: 'Not configured', color: '#8fa6bc', display: 'N/A' };
  const pass = direction === 'higher' ? actual >= target : actual <= target;
  return { name, actual, target, status: pass ? 'On target' : 'Off target', color: pass ? '#3ee9b3' : '#ff5570', display: `${formatter(actual)} / ${formatter(target)}` };
}

function buildDataQuality(context) {
  const {
    accidents, trainings, incidentCapa, nearMiss, workingHoursRows,
    accidentLostHours, workingLostHours, accidentMedicalCost, monthlyMedicalCost,
    observationReported, observationCompleted, observationPending,
    departmentMedicalAllocated, medicalCost, riskMismatchCount, targetConfigured,
    rateScopeAvailable, departmentFilter,
  } = context;
  const accidentQuality = fieldCompleteness(accidents, [
    { test: (row) => Boolean(pick(row, ['incidentDate', 'accidentDate', 'date'], '')) },
    { test: (row) => Boolean(pick(row, ['department'], '')) },
    { test: (row) => Boolean(pick(row, ['accidentType', 'recordability'], '')) },
    { test: (row) => Boolean(pick(row, ['bodyPart', 'injuryType'], '')) },
    { test: (row) => Boolean(pick(row, ['rootCauseCategory', 'rootCause'], '')) },
    { test: (row) => Boolean(pick(row, ['correctiveAction'], '')) },
    { test: (row) => calculatedRiskScore(row) > 0 },
  ]);
  const trainingQuality = fieldCompleteness(trainings, [
    { test: (row) => Boolean(pick(row, ['trainingDate', 'date'], '')) },
    { test: (row) => Boolean(txt(pick(row, ['trainingTopic', 'training'], '')).replace('Not specified', '')) },
    { test: (row) => num(pick(row, ['trainingHours', 'hours'], 0)) > 0 },
    { test: (row) => num(pick(row, ['participantCount', 'participants', 'numberOfParticipants'], 0)) > 0 },
    { test: (row) => Boolean(pick(row, ['department'], '')) },
  ]);
  const capaQuality = fieldCompleteness(incidentCapa, [
    { test: (row) => Boolean(pick(row, ['actionDescription', 'correctiveAction'], '')) },
    { test: (row) => Boolean(pick(row, ['actionOwner', 'responsiblePerson'], '')) },
    { test: (row) => Boolean(pick(row, ['targetDate', 'dueDate'], '')) },
    { test: (row) => Boolean(pick(row, ['status', 'caStatus'], '')) },
    { test: (row) => Boolean(pick(row, ['verificationStatus'], '')) },
  ]);
  const exposureQuality = fieldCompleteness(workingHoursRows, [
    { test: (row) => recordMonth(row, ['date']) > 0 },
    { test: (row) => num(pick(row, ['workingHours', 'totalWorkingHours'], 0)) > 0 },
    { test: (row) => num(pick(row, ['employeeCount'], 0)) > 0 },
    { test: (row) => num(pick(row, ['daysWorked'], 0)) > 0 },
  ]);
  const metrics = [
    { name: 'Accident records', value: accidentQuality.score, count: accidents.length },
    { name: 'Training records', value: trainingQuality.score, count: trainings.length },
    { name: 'Incident CAPA', value: capaQuality.score, count: incidentCapa.length },
    { name: 'Exposure records', value: exposureQuality.score, count: workingHoursRows.length },
  ];
  const total = accidentQuality.total + trainingQuality.total + capaQuality.total + exposureQuality.total;
  const complete = accidentQuality.complete + trainingQuality.complete + capaQuality.complete + exposureQuality.complete;
  const score = total ? complete / total * 100 : 100;
  const issues = [];
  const missingTargetDates = incidentCapa.filter((row) => !pick(row, ['targetDate', 'dueDate'], '')).length;
  const missingTrainingHours = trainings.filter((row) => num(pick(row, ['trainingHours', 'hours'], 0)) <= 0).length;
  const missingExposureContext = workingHoursRows.filter((row) => num(pick(row, ['employeeCount'], 0)) <= 0 || num(pick(row, ['daysWorked'], 0)) <= 0).length;
  const unclassifiedObservations = Math.max(0, observationReported - observationCompleted - observationPending);
  const lostVariance = workingLostHours - accidentLostHours;
  const medicalVariance = monthlyMedicalCost - accidentMedicalCost;
  const unallocatedMedical = Math.max(0, medicalCost - departmentMedicalAllocated);
  if (missingTargetDates) issues.push({ level: 'critical', title: 'Incident CAPA target dates missing', value: missingTargetDates, detail: 'Overdue and on-time closure performance cannot be calculated.' });
  if (unclassifiedObservations) issues.push({ level: 'critical', title: 'Observation status not classified', value: unclassifiedObservations, detail: 'Reported observations do not reconcile to completed plus pending actions.' });
  if (unallocatedMedical > 1) issues.push({ level: 'warning', title: 'Medical cost not allocated by department', value: formatMoney(unallocatedMedical), detail: 'Company total exceeds the sum of department allocations.' });
  if (riskMismatchCount) issues.push({ level: 'info', title: 'Legacy risk labels normalized', value: riskMismatchCount, detail: 'Original labels were preserved as legacyRiskLevel; the dashboard uses the standard 5×5 score bands.' });
  if (Math.abs(lostVariance) > 0.01) issues.push({ level: 'warning', title: 'Lost-hour reconciliation difference', value: fixed(lostVariance, 2), detail: 'Working-hours summary and accident case totals do not match.' });
  if (Math.abs(medicalVariance) > 1) issues.push({ level: 'warning', title: 'Medical-cost reconciliation difference', value: formatMoney(medicalVariance), detail: 'Monthly totals and case-level expenses do not match.' });
  if (missingTrainingHours) issues.push({ level: 'warning', title: 'Training duration missing', value: missingTrainingHours, detail: 'Training hours and man-hours are understated.' });
  if (missingExposureContext) issues.push({ level: 'warning', title: 'Exposure context incomplete', value: missingExposureContext, detail: 'Employee count or days worked is missing from exposure records.' });
  if (!targetConfigured) issues.push({ level: 'info', title: 'Management targets not configured', value: 0, detail: 'Enter annual HSE targets in Company Settings for target-vs-actual decisions.' });
  if (departmentFilter && !rateScopeAvailable) issues.push({ level: 'critical', title: 'Department rate unavailable', value: 'N/A', detail: 'Department-specific working hours are required before calculating TRIR, LTIFR or severity rates.' });
  const hasCritical = issues.some((item) => item.level === 'critical');
  const hasWarning = issues.some((item) => item.level === 'warning');
  const status = hasCritical ? 'Attention' : hasWarning ? 'Monitor' : 'Complete';
  const color = hasCritical ? '#ff5570' : hasWarning ? '#f8c93a' : '#3ee9b3';
  return {
    score, status, color, metrics, issues, missingTargetDates, missingTrainingHours, missingExposureContext,
    unclassifiedObservations, lostVariance, medicalVariance, unallocatedMedical,
  };
}

export function getHSEFilterOptions(db = {}) {
  const tables = [safe(db.accidents), safe(db.trainings), safe(db.correctiveActions), safe(db.nearMiss), safe(db.workingHours), safe(db.medicalExpenses)];
  const years = new Set();
  tables.forEach((rows) => rows.forEach((row) => {
    const year = recordYear(row, ['incidentDate', 'accidentDate', 'trainingDate', 'expenseDate', 'date', 'createdAt']);
    if (year) years.add(year);
  }));
  const departments = new Set();
  [safe(db.accidents), safe(db.correctiveActions), safe(db.workingHours), safe(db.medicalExpenses)].forEach((rows) => rows.forEach((row) => {
    const department = txt(pick(row, ['department', 'dept'], ''));
    if (department && !isGlobalDepartment(department)) departments.add(department);
  }));
  return {
    years: [...years].sort((a, b) => b - a),
    departments: [...departments].sort((a, b) => a.localeCompare(b)),
    periods: ['YTD', 'Q1', 'Q2', 'Q3', 'Q4', ...HSE_MONTHS, 'Full Year'],
  };
}

export function buildHSEExecutiveModel(db = {}, filters = {}) {
  const applied = {
    year: filters.year || 'All',
    period: filters.period || 'YTD',
    department: filters.department || 'All Departments',
  };
  const allAccidents = safe(db.accidents);
  const allTrainings = safe(db.trainings);
  const allCorrectiveActions = safe(db.correctiveActions);
  const allNearMiss = safe(db.nearMiss);
  const allWorkingHours = safe(db.workingHours);
  const allMedicalExpenses = safe(db.medicalExpenses);
  const esgMetrics = safe(db.esgMetrics);
  const departmentFilter = applied.department !== 'All Departments';

  const accidents = exactDepartmentRows(allAccidents, applied, ['incidentDate', 'accidentDate', 'date', 'createdAt']);
  const trainings = exactDepartmentRows(allTrainings, applied, ['trainingDate', 'date', 'createdAt']);
  const nearMiss = exactDepartmentRows(allNearMiss, applied, ['date', 'createdAt']);
  const filteredActions = filterRows(allCorrectiveActions, applied, ['targetDate', 'closedDate', 'date', 'createdAt']);
  const correctiveActions = departmentFilter ? filteredActions.filter((row) => txt(pick(row, ['department'], '')) === applied.department) : filteredActions;
  const observationSummaryActions = correctiveActions.filter(isObservationAggregateAction);
  const incidentCapa = correctiveActions.filter((row) => !isObservationAggregateAction(row));

  const allWorkingFiltered = filterRows(allWorkingHours, applied, ['date', 'createdAt']);
  const exactWorkingRows = departmentFilter ? allWorkingFiltered.filter((row) => txt(pick(row, ['department'], '')) === applied.department) : [];
  const globalWorkingRows = allWorkingFiltered.filter((row) => isGlobalDepartment(pick(row, ['department'], '')));
  const workingHoursRows = departmentFilter ? exactWorkingRows : (globalWorkingRows.length ? globalWorkingRows : allWorkingFiltered);
  const rateScopeAvailable = workingHoursRows.length > 0 && sum(workingHoursRows, ['workingHours', 'totalWorkingHours', 'regularHours', 'hours']) > 0;

  const allMedicalFiltered = filterRows(allMedicalExpenses, applied, ['expenseDate', 'date', 'createdAt']);
  const medicalExpenseRows = departmentFilter
    ? allMedicalFiltered.filter((row) => txt(pick(row, ['department'], '')) === applied.department)
    : allMedicalFiltered;

  const firstAid = accidents.filter(isFirstAid).length;
  const recordable = accidents.filter(isRecordable).length;
  const medical = accidents.filter(isMedical).length;
  const otherCases = Math.max(0, accidents.length - firstAid - recordable - medical);
  const ltiCases = accidents.filter(isApprovedLti).length;
  const accidentLostHours = accidents.reduce((total, row) => total + lostHours(row), 0);
  const workingLostHours = sum(workingHoursRows, ['lostHours', 'lostTimeHours', 'lostTime']);
  const workingHours = sum(workingHoursRows, ['workingHours', 'totalWorkingHours', 'regularHours', 'hours']);
  const accidentMedicalCost = accidents.reduce((total, row) => total + caseMedicalCost(row), 0);
  const monthlyMedicalRows = medicalExpenseRows.filter((row) => txt(row.type).toLowerCase().includes('monthly'));
  const departmentMedicalRows = medicalExpenseRows.filter((row) => txt(row.type).toLowerCase().includes('department'));
  const allDepartmentMedicalRows = allMedicalFiltered.filter((row) => txt(row.type).toLowerCase().includes('department'));
  const monthlyMedicalCost = sum(monthlyMedicalRows, ['amountLkr', 'amountLKR', 'amount', 'medicalExpenseAmount']);
  const explicitDepartmentMedicalAllocated = sum(allDepartmentMedicalRows, ['amountLkr', 'amountLKR', 'amount', 'medicalExpenseAmount']);
  const medicalCost = departmentFilter
    ? (accidentMedicalCost || sum(departmentMedicalRows, ['amountLkr', 'amountLKR', 'amount', 'medicalExpenseAmount']))
    : (monthlyMedicalRows.length ? monthlyMedicalCost : (accidentMedicalCost || sum(medicalExpenseRows, ['amountLkr', 'amountLKR', 'amount', 'medicalExpenseAmount'])));
  const caseAllocationReconciled = !departmentFilter && medicalCost > 0 && accidentMedicalCost > 0 && Math.abs(accidentMedicalCost - medicalCost) <= Math.max(1, medicalCost * 0.01);
  const departmentMedicalAllocated = departmentFilter
    ? accidentMedicalCost
    : (caseAllocationReconciled ? accidentMedicalCost : explicitDepartmentMedicalAllocated);
  const medicalUnallocated = departmentFilter ? 0 : Math.max(0, medicalCost - departmentMedicalAllocated);
  const medicalAllocationRate = medicalCost > 0 ? Math.min(100, departmentMedicalAllocated / medicalCost * 100) : 100;
  const medicalAllocationSource = caseAllocationReconciled ? 'Accident case-level allocation' : 'Medical expense department totals';

  const openCapa = incidentCapa.filter((row) => !isClosed(row));
  const closedCapa = incidentCapa.filter(isClosed);
  const verifiedCapa = incidentCapa.filter((row) => includesAny(row, ['verificationStatus'], ['verified']));
  const targetDatedCapa = incidentCapa.filter((row) => Boolean(pick(row, ['targetDate', 'dueDate'], '')));
  const now = new Date();
  const overdueCapa = openCapa.filter((row) => {
    const raw = pick(row, ['targetDate', 'dueDate'], '');
    const date = raw ? new Date(raw) : null;
    return date && !Number.isNaN(date.getTime()) && date < now;
  });

  const observationReported = nearMiss.reduce((total, row) => total + observationValues(row).reported, 0);
  const hseTeamReported = sum(nearMiss, ['hseTeamCount']) || nearMiss.filter((row) => txt(row.source).toLowerCase().includes('hse')).length;
  const shopFloorReported = sum(nearMiss, ['shopFloorCount']) || nearMiss.filter((row) => txt(row.source).toLowerCase().includes('shop')).length;
  const observationCompleted = nearMiss.reduce((total, row) => total + observationValues(row).completed, 0);
  const observationPending = nearMiss.reduce((total, row) => total + observationValues(row).pending, 0);
  const observationUnclassified = nearMiss.reduce((total, row) => total + observationValues(row).unclassified, 0);
  const observationClassified = observationCompleted + observationPending;
  const observationClosureAllRate = observationReported ? observationCompleted / observationReported * 100 : null;
  const observationClosureClassifiedRate = observationClassified ? observationCompleted / observationClassified * 100 : null;

  const trainingHours = sum(trainings, ['trainingHours', 'hours', 'duration']);
  const trainingParticipants = sum(trainings, ['participantCount', 'participants', 'numberOfParticipants', 'noOfParticipants', 'attendees']);
  const trainingManHours = trainings.reduce((total, row) => total + num(pick(row, ['trainingHours', 'hours', 'duration'], 0)) * num(pick(row, ['participantCount', 'participants', 'numberOfParticipants', 'noOfParticipants', 'attendees'], 0)), 0);

  const allIncidentRate = rateScopeAvailable ? accidents.length * 1_000_000 / workingHours : null;
  const trir = rateScopeAvailable ? recordable * 1_000_000 / workingHours : null;
  const ltifr = rateScopeAvailable ? ltiCases * 1_000_000 / workingHours : null;
  const lostHourRate = rateScopeAvailable ? accidentLostHours * 1_000_000 / workingHours : null;
  const medicalCostRate = rateScopeAvailable ? medicalCost * 1_000_000 / workingHours : null;

  const incidentMix = [
    { name: 'Recordable', value: recordable, records: accidents.filter(isRecordable) },
    { name: 'First Aid', value: firstAid, records: accidents.filter((row) => !isRecordable(row) && isFirstAid(row)) },
    { name: 'Medical Treatment', value: medical, records: accidents.filter((row) => !isRecordable(row) && isMedical(row)) },
    { name: 'Other', value: otherCases, records: accidents.filter((row) => !isFirstAid(row) && !isMedical(row) && !isRecordable(row)) },
  ].filter((item) => item.value > 0);

  const departmentSummary = stackedDepartmentSummary(accidents, caseAllocationReconciled ? [] : allDepartmentMedicalRows);
  const rootCausePareto = pareto(accidents, ['rootCauseCategory', 'rootCause', 'immediateCause'], () => 1, 'Not recorded');
  const bodyPartPareto = pareto(accidents, ['bodyPart', 'injuryType', 'injuredBodyPart'], () => 1, 'Not recorded');
  const machineHotspots = pareto(accidents, ['lineMachine', 'lineOrMachine', 'location'], () => 1, 'Not recorded');
  const monthlyIncidents = monthlySeries(accidents, ['incidentDate', 'accidentDate', 'date', 'createdAt'], () => 1);
  const monthlyLostHours = monthlySeries(accidents, ['incidentDate', 'accidentDate', 'date', 'createdAt'], (row) => lostHours(row));
  const monthlyWorkingHours = monthlySeries(workingHoursRows, ['date', 'createdAt'], (row) => num(pick(row, ['workingHours', 'totalWorkingHours', 'regularHours', 'hours'], 0)));
  const monthlyMedicalCostTrend = monthlyMedicalRows.length
    ? monthlySeries(monthlyMedicalRows, ['expenseDate', 'date', 'createdAt'], (row) => num(pick(row, ['amountLkr', 'amountLKR', 'amount', 'medicalExpenseAmount'], 0)))
    : monthlySeries(accidents, ['incidentDate', 'accidentDate', 'date', 'createdAt'], (row) => caseMedicalCost(row));
  const medicalByDepartment = departmentSummary.filter((item) => item.medicalCost > 0).map((item) => ({ name: item.name, value: item.medicalCost, records: item.records })).sort((a, b) => b.value - a.value);

  const nearMissMonthly = HSE_MONTHS.map((name, index) => {
    const rows = nearMiss.filter((row) => recordMonth(row, ['date', 'createdAt']) === index + 1);
    return {
      name, month: index + 1,
      hseTeam: sum(rows, ['hseTeamCount']), shopFloor: sum(rows, ['shopFloorCount']),
      reported: rows.reduce((total, row) => total + observationValues(row).reported, 0),
      completed: rows.reduce((total, row) => total + observationValues(row).completed, 0),
      pending: rows.reduce((total, row) => total + observationValues(row).pending, 0),
      unclassified: rows.reduce((total, row) => total + observationValues(row).unclassified, 0),
      records: rows,
    };
  });

  const trainingMonthly = HSE_MONTHS.map((name, index) => {
    const rows = trainings.filter((row) => recordMonth(row, ['trainingDate', 'date', 'createdAt']) === index + 1);
    return {
      name, month: index + 1, sessions: rows.length,
      hours: sum(rows, ['trainingHours', 'hours', 'duration']),
      participants: sum(rows, ['participantCount', 'participants', 'numberOfParticipants', 'noOfParticipants', 'attendees']),
      manHours: rows.reduce((total, row) => total + num(pick(row, ['trainingHours', 'hours', 'duration'], 0)) * num(pick(row, ['participantCount', 'participants', 'numberOfParticipants', 'noOfParticipants', 'attendees'], 0)), 0),
      records: rows,
    };
  });
  const trainingCategoryMap = new Map();
  trainings.forEach((row) => {
    const category = trainingCategory(pick(row, ['trainingTopic', 'training'], ''), pick(row, ['trainingCategory'], ''));
    if (!trainingCategoryMap.has(category)) trainingCategoryMap.set(category, { name: category, value: 0, hours: 0, participants: 0, records: [] });
    const item = trainingCategoryMap.get(category);
    item.value += 1;
    item.hours += num(pick(row, ['trainingHours', 'hours'], 0));
    item.participants += num(pick(row, ['participantCount', 'participants', 'numberOfParticipants', 'noOfParticipants'], 0));
    item.records.push(row);
  });
  const trainingCategories = [...trainingCategoryMap.values()].sort((a, b) => b.value - a.value);
  const criticalTopics = [
    ['Fire & Emergency', ['fire', 'emergency', 'drill']],
    ['Chemical / Spill', ['chemical', 'spill', 'sds']],
    ['First Aid', ['first aid']],
    ['LOTO / Permit', ['loto', 'hot work', 'confined', 'work at height']],
    ['Ergonomics', ['ergonomic', 'material handling', 'forklift']],
    ['Environment', ['iso 14001', 'waste', 'ghg']],
  ].map(([name, terms]) => {
    const records = trainings.filter((row) => terms.some((term) => txt(pick(row, ['trainingTopic', 'training'], '')).toLowerCase().includes(term)));
    return { name, value: records.length, hours: sum(records, ['trainingHours', 'hours']), participants: sum(records, ['participantCount', 'participants', 'numberOfParticipants', 'noOfParticipants']), records };
  });

  const capaStatus = [
    { name: 'Open Incident CAPA', value: openCapa.length, records: openCapa },
    { name: 'Closed Incident CAPA', value: closedCapa.length, records: closedCapa },
  ];
  const capaByDepartment = groupRecords(incidentCapa, ['department'], () => 1, 'Unknown').map((item) => ({
    ...item, open: item.records.filter((row) => !isClosed(row)).length, closed: item.records.filter(isClosed).length,
  }));

  const heatmapDepartments = departmentSummary.slice(0, 7).map((item) => item.name);
  const departmentMonthHeatmap = heatmapDepartments.flatMap((department) => HSE_MONTHS.map((monthName, index) => {
    const records = accidents.filter((row) => txt(pick(row, ['department'], '')) === department && recordMonth(row, ['incidentDate', 'accidentDate', 'date', 'createdAt']) === index + 1);
    return { department, month: monthName, monthIndex: index + 1, value: records.length, records };
  }));

  const riskMatrix = buildRiskMatrix(accidents);
  const riskMismatchRecords = accidents.filter((row) => {
    const saved = txt(pick(row, ['legacyRiskLevel', 'riskLevel'], '')).toLowerCase();
    return saved && saved !== standardRiskLevel(calculatedRiskScore(row)).toLowerCase();
  });
  const historicalSafety = numericHistoricalSafety(esgMetrics);
  const targets = targetConfig(db, applied.year);
  const targetStatus = [
    targetEvaluation('TRIR', trir, targets.trir, 'lower', (value) => fixed(value, 2)),
    targetEvaluation('LTIFR', ltifr, targets.ltifr, 'lower', (value) => fixed(value, 2)),
    targetEvaluation('Lost hours', accidentLostHours, targets.lostHours, 'lower', (value) => fixed(value, 2)),
    targetEvaluation('Observation closure', observationClosureAllRate, targets.observationClosure, 'higher', (value) => `${fixed(value, 1)}%`),
    targetEvaluation('Training hours', trainingHours, targets.trainingHours, 'higher', (value) => fixed(value, 1)),
    targetEvaluation('Open incident CAPA', openCapa.length, targets.openCapa, 'lower', (value) => String(Math.round(num(value)))),
    targetEvaluation('Medical cost', medicalCost, targets.medicalCost, 'lower', (value) => formatMoney(value, true)),
  ];
  const coverage = buildCoverage({ accidents, trainings, nearMiss, workingHoursRows, medicalExpenseRows, filters: applied });
  const dataQuality = buildDataQuality({
    accidents, trainings, incidentCapa, nearMiss, workingHoursRows,
    accidentLostHours, workingLostHours, accidentMedicalCost, monthlyMedicalCost,
    observationReported, observationCompleted, observationPending,
    departmentMedicalAllocated, medicalCost, riskMismatchCount: riskMismatchRecords.length,
    targetConfigured: targets.configured, rateScopeAvailable, departmentFilter,
  });

  const topDepartment = departmentSummary[0] || null;
  const topRootCause = rootCausePareto[0] || null;
  const repeatGroups = rootCausePareto.filter((item) => item.value > 1);
  const repeatIncidentCases = repeatGroups.reduce((total, item) => total + item.value, 0);
  const repeatIncidentRate = accidents.length ? repeatIncidentCases / accidents.length * 100 : 0;
  const highPotential = accidents.filter((row) => num(pick(row, ['potentialSeverity'], 0)) >= 4);
  const alerts = [];
  if (openCapa.length) alerts.push({ level: 'critical', title: `${openCapa.length} open incident CAPA`, detail: targetDatedCapa.length ? `${overdueCapa.length} are overdue.` : 'Target dates are missing; overdue performance is not assessable.', records: openCapa });
  if (observationPending) alerts.push({ level: 'warning', title: `${compactNumber(observationPending)} observation actions pending`, detail: `${fixed(observationClosureAllRate, 1)}% of all reported observations are completed.`, records: nearMiss });
  if (observationUnclassified) alerts.push({ level: 'critical', title: `${observationUnclassified} observation statuses unclassified`, detail: 'Reported does not equal completed plus pending.', records: nearMiss });
  if (medicalUnallocated > 1) alerts.push({ level: 'warning', title: `${formatMoney(medicalUnallocated)} medical cost unallocated`, detail: `${fixed(medicalAllocationRate, 1)}% is allocated by department.`, records: allDepartmentMedicalRows });
  if (topDepartment) alerts.push({ level: 'warning', title: `${topDepartment.name} is the leading incident hotspot`, detail: `${topDepartment.total} cases and ${fixed(topDepartment.lostHours, 2)} lost hours. Internal index ${fixed(topDepartment.internalRiskIndex, 0)}.`, records: topDepartment.records });
  if (topRootCause) alerts.push({ level: 'info', title: `Top root cause: ${topRootCause.name}`, detail: `${topRootCause.value} cases (${fixed(topRootCause.share, 1)}% of incidents).`, records: topRootCause.records });
  if (!targets.configured) alerts.push({ level: 'info', title: 'Annual HSE targets not configured', detail: 'Set target values in Company Settings to enable target-vs-actual status.', records: [] });
  if (departmentFilter && !rateScopeAvailable) alerts.push({ level: 'critical', title: 'Department rates shown as N/A', detail: `No ${applied.department} working-hours records are available.`, records: [] });

  const criticalTriggers = [overdueCapa.length > 0, highPotential.length > 0, dataQuality.issues.some((item) => item.level === 'critical')].filter(Boolean).length;
  const internalControlScore = Math.max(0, Math.min(100,
    100
    - Math.min(30, openCapa.length * 3)
    - Math.min(18, observationPending * 0.35)
    - Math.min(12, observationUnclassified * 0.6)
    - Math.min(15, criticalTriggers * 6)
    - Math.min(10, (100 - dataQuality.score) * 0.25)
    + Math.min(8, closedCapa.length * 0.5)
  ));
  const decisionStatus = criticalTriggers > 0 || openCapa.length > 0
    ? { label: 'Attention', color: '#ff5570' }
    : internalControlScore >= 80
      ? { label: 'Controlled', color: '#3ee9b3' }
      : { label: 'Monitor', color: '#f8c93a' };

  return {
    filters: applied,
    coverage,
    targets,
    targetStatus,
    rateScope: {
      available: rateScopeAvailable,
      scope: departmentFilter ? applied.department : 'Company-wide',
      reason: rateScopeAvailable ? 'Working-hours denominator available.' : departmentFilter ? 'Department-specific working hours are unavailable.' : 'Working-hours denominator is unavailable.',
    },
    source: { accidents, trainings, correctiveActions, incidentCapa, observationSummaryActions, nearMiss, workingHoursRows, medicalExpenseRows, esgMetrics, medicalAllocationSource },
    kpis: {
      totalCases: accidents.length, firstAid, medical, recordable, ltiCases,
      lostHours: accidentLostHours, workingLostHours, workingHours, medicalCost,
      medicalDepartmentAllocated: departmentMedicalAllocated, medicalUnallocated, medicalAllocationRate, medicalAllocationSource,
      openCapa: openCapa.length, closedCapa: closedCapa.length, verifiedCapa: verifiedCapa.length,
      overdueCapa: overdueCapa.length, targetDateCoverage: incidentCapa.length ? targetDatedCapa.length / incidentCapa.length * 100 : 100,
      observationSummaryActions: observationSummaryActions.length,
      observationReported, hseTeamReported, shopFloorReported, observationCompleted, observationPending, observationUnclassified,
      observationClosureRate: observationClosureAllRate,
      observationClosureAllRate, observationClosureClassifiedRate,
      trainingSessions: trainings.length, trainingHours, trainingParticipants, trainingManHours,
      allIncidentRate, trir, ltifr, severityRate: lostHourRate, lostHourRate, medicalCostRate,
      internalControlScore, controlScore: internalControlScore, controlStatus: decisionStatus, decisionStatus,
      repeatIncidentRate, highPotentialCount: highPotential.length,
    },
    incidentMix, departmentSummary, rootCausePareto, bodyPartPareto, machineHotspots,
    monthlyIncidents, monthlyLostHours, monthlyWorkingHours, monthlyMedicalCostTrend, medicalByDepartment,
    nearMissMonthly, trainingMonthly, trainingCategories, criticalTopics,
    capaStatus, capaByDepartment, departmentMonthHeatmap, riskMatrix, historicalSafety,
    latestIncidents: latestRows(accidents, 8), dataQuality, alerts, riskMismatchRecords,
  };
}
