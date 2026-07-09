import { getRecords } from './tempDb.js';

const safe = (value) => Array.isArray(value) ? value : [];
const n = (value) => { const parsed = Number(value ?? 0); return Number.isFinite(parsed) ? parsed : 0; };
const txt = (value) => value == null ? '' : String(typeof value === 'object' ? (value.name || value.label || value.value || '') : value);
const hasAny = (row, keys, terms) => keys.map((key) => txt(row?.[key]).toLowerCase()).join(' ').split(/\s+/).join(' ').includes(terms.find((term) => keys.map((key) => txt(row?.[key]).toLowerCase()).join(' ').includes(term)) || '__never__');

function pick(row, keys, fallback = '') {
  for (const key of keys) if (row?.[key] !== undefined && row?.[key] !== null && row?.[key] !== '') return row[key];
  return fallback;
}

export function sumKeys(records, keys) {
  return safe(records).reduce((sum, row) => sum + n(pick(row, keys, 0)), 0);
}

export function countBy(records, keys, fallback = 'Unknown') {
  return safe(records).reduce((acc, row) => {
    const label = txt(pick(row, Array.isArray(keys) ? keys : [keys], fallback)).trim() || fallback;
    acc[label] = (acc[label] || 0) + 1;
    return acc;
  }, {});
}

function groupSum(records, groupKeys, valueKeys, fallback = 'Unknown') {
  return safe(records).reduce((acc, row) => {
    const label = txt(pick(row, groupKeys, fallback)).trim() || fallback;
    acc[label] = (acc[label] || 0) + n(pick(row, valueKeys, 0));
    return acc;
  }, {});
}

function monthOf(row, dateKeys) {
  const direct = pick(row, ['month', 'periodMonth'], '');
  if (direct !== '') {
    const m = Number(direct);
    if (m >= 1 && m <= 12) return m;
  }
  const d = new Date(pick(row, dateKeys, ''));
  return Number.isNaN(d.getTime()) ? 0 : d.getMonth() + 1;
}

export function monthlyTrend(records, dateKeys, valueKeys = null) {
  const labels = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const rows = labels.map((label, index) => ({ label, month: index + 1, value: 0 }));
  safe(records).forEach((row) => {
    const m = monthOf(row, dateKeys);
    if (m >= 1 && m <= 12) rows[m - 1].value += valueKeys ? n(pick(row, valueKeys, 0)) : 1;
  });
  return rows;
}

export function calculateHSEData(year = 'All', month = 'All', department = 'All') {
  let accidents = safe(getRecords('accidents'));
  let correctiveActions = safe(getRecords('correctiveActions'));
  let trainings = safe(getRecords('trainings'));
  let workingRecords = safe(getRecords('workingHours'));
  let medicalExpenseRecords = safe(getRecords('medicalExpenses'));
  let nearMissRecords = safe(getRecords('nearMiss'));

  const filterRecord = (row) => {
    const yearOk = !year || year === 'All' || String(row.year || new Date(row.accidentDate || row.date || row.createdAt || '').getFullYear()) === String(year);
    const monthOk = !month || month === 'All' || String(row.month || '') === String(month);
    const deptOk = !department || department === 'All' || row.department === department;
    return yearOk && monthOk && deptOk;
  };
  accidents = accidents.filter(filterRecord);
  correctiveActions = correctiveActions.filter((row) => !department || department === 'All' || row.department === department);

  const totalAccidents = accidents.length;
  const firstAid = accidents.filter((a) => ['first aid', 'first-aid', 'firstaid'].some((t) => [a.accidentType, a.treatmentLevel, a.incidentType, a.classification].map(txt).join(' ').toLowerCase().includes(t))).length;
  const medical = accidents.filter((a) => ['medical', 'mtc', 'treatment'].some((t) => [a.accidentType, a.treatmentLevel, a.incidentType, a.classification].map(txt).join(' ').toLowerCase().includes(t))).length;
  const reportable = accidents.filter((a) => ['recordable', 'reportable'].some((t) => [a.recordability, a.accidentType, a.incidentType, a.classification].map(txt).join(' ').toLowerCase().includes(t))).length;
  const totalLostHours = sumKeys(accidents, ['lostHours', 'lostTimeHours', 'lostTime', 'lost_hours']);
  const accidentMedicalExpense = sumKeys(accidents, ['medicalExpense', 'medicalExpenseAmount', 'medicalExpenseLKR', 'medicalCost', 'expense']);
  const monthlyMedicalExpense = sumKeys(medicalExpenseRecords, ['amountLkr', 'amountLKR', 'amount', 'medicalExpenseAmount']);
  const totalMedicalExpense = accidentMedicalExpense + monthlyMedicalExpense;
  const nearMiss = nearMissRecords.length || accidents.filter((a) => txt(a.incidentCategory).toLowerCase().includes('near miss')).length;
  const unsafe = accidents.filter((a) => txt(a.incidentCategory).toLowerCase().includes('unsafe')).length;
  const pendingActions = correctiveActions.filter((ca) => !['closed', 'completed', 'verified'].includes(txt(ca.caStatus || ca.status).toLowerCase())).length;
  const completedActions = correctiveActions.filter((ca) => ['closed', 'completed', 'verified'].includes(txt(ca.caStatus || ca.status).toLowerCase())).length;
  const workingHours = sumKeys(workingRecords, ['workingHours', 'totalWorkingHours', 'regularHours']) || 2000000;
  const afr = workingHours > 0 ? Number(((totalAccidents / workingHours) * 1000000).toFixed(2)) : 0;
  const trainingHours = sumKeys(trainings, ['trainingHours', 'hours', 'duration']);

  return {
    kpis: { totalAccidents, firstAid, medical, reportable, lostTime: accidents.filter((a) => n(pick(a, ['lostHours', 'lostTimeHours', 'lostTime'], 0)) > 0).length, totalLostHours, totalMedicalExpense, nearMiss: nearMiss + unsafe, pendingActions, completedActions, workingHours, afr, trainingHours },
    charts: {
      incidentTypes: countBy(accidents, ['accidentType', 'incidentType'], 'Unknown'),
      injuryBodyParts: countBy(accidents, ['bodyPart', 'injuryType'], 'Unknown'),
      rootCauses: countBy(accidents, ['rootCauseSubCategory', 'rootCauseCategory', 'rootCause'], 'Unknown'),
      incidentCauseCategory: countBy(accidents, ['rootCauseCategory', 'immediateCause'], 'Unknown'),
      departmentIncidents: countBy(accidents, ['department'], 'Unknown'),
      depLostHours: groupSum(accidents, ['department'], ['lostHours', 'lostTimeHours', 'lostTime'], 'Unknown'),
      depMedicalExpense: groupSum(accidents, ['department'], ['medicalExpense', 'medicalExpenseAmount', 'medicalExpenseLKR', 'medicalCost'], 'Unknown'),
      monthlyTrendArray: monthlyTrend(accidents, ['accidentDate', 'date', 'createdAt']),
      medicalTrendArray: monthlyTrend(accidents, ['accidentDate', 'date', 'createdAt'], ['medicalExpense', 'medicalExpenseAmount', 'medicalExpenseLKR', 'medicalCost']),
      correctiveActions: countBy(correctiveActions, ['caStatus', 'status'], 'Pending'),
      tf: 0,
      ts: reportable
    }
  };
}

export function calculateESGData(year = 'All', period = 'All') {
  let metrics = safe(getRecords('esgMetrics'));
  if (year && year !== 'All') metrics = metrics.filter((m) => String(m.year) === String(year));
  if (period && period !== 'All') metrics = metrics.filter((m) => String(m.period) === String(period) || String(m.month) === String(period));
  const match = (name) => metrics.filter((m) => txt(m.metricName).toLowerCase().includes(name.toLowerCase()));
  const value = (name) => sumKeys(match(name), ['value']);
  const target = (name) => pick(match(name)[0] || {}, ['targetValue', 'standardValue'], '-');
  const concerns = metrics.filter((m) => txt(m.metricName).toLowerCase().includes('concern') || txt(m.metricCategory).toLowerCase() === 'social');
  const trend = (name) => ['Jan','Feb','Mar','Q1','Q2','Q3','Q4'].map((p) => {
    const rec = match(name).find((m) => String(m.period) === p || String(m.month) === p);
    return { period: p, value: n(rec?.value), target: n(rec?.targetValue), standard: n(rec?.standardValue) };
  });
  return {
    kpis: {
      ghg: { value: value('GHG'), target: target('GHG') },
      scrap: { value: value('Scrap'), target: target('Scrap') },
      recycling: { value: value('Recycling'), target: target('Recycling') },
      noiseDay: { value: value('Noise Level - Day'), target: target('Noise Level - Day') },
      noiseNight: { value: value('Noise Level - Night'), target: target('Noise Level - Night') },
      tf: { value: value('Total Fatalities'), target: target('Total Fatalities') },
      ts: { value: value('Total Recordable'), target: target('Total Recordable') },
      concerns: { value: value('Concern'), target: target('Concern') }
    },
    charts: { ghgTrend: trend('GHG'), scrapTrend: trend('Scrap'), recyclingTrend: trend('Recycling'), noiseDayTrend: trend('Noise Level - Day'), noiseNightTrend: trend('Noise Level - Night'), tfTrend: trend('Total Fatalities'), tsTrend: trend('Total Recordable'), concernCats: countBy(concerns, ['metricName', 'metricCategory'], 'Concern') },
    metrics
  };
}
