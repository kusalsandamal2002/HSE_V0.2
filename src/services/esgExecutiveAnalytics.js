const safeArray = (value) => (Array.isArray(value) ? value : []);
const text = (value) => {
  if (value == null) return '';
  if (typeof value === 'object') return String(value.name || value.label || value.title || value.value || '');
  return String(value);
};
const number = (value) => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const cleaned = String(value ?? '').replace(/,/g, '').trim();
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
};
const pick = (record, keys, fallback = '') => {
  for (const key of keys) {
    const value = record?.[key];
    if (value !== undefined && value !== null && value !== '') return value;
  }
  return fallback;
};
const lower = (value) => text(value).toLowerCase();
const contains = (value, terms) => terms.some((term) => lower(value).includes(term));

export const ESG_VIEW_ORDER = ['executive', 'environment', 'social', 'governance'];
export const ESG_VIEW_LABELS = {
  executive: 'Executive Overview',
  environment: 'Environmental Intelligence',
  social: 'Social & Safety',
  governance: 'Governance & Data Quality',
};

export function fixed(value, digits = 1) {
  const n = number(value);
  return n == null ? 'N/A' : n.toFixed(digits);
}

export function compactNumber(value) {
  const n = number(value);
  if (n == null) return 'N/A';
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export function classifyESGMetric(record) {
  const name = lower(pick(record, ['metricName', 'name', 'metric', 'remarks']));
  const category = lower(pick(record, ['metricCategory', 'category']));
  const isAggregate = Boolean(record?.isAggregate) || name === 'stakeholder concerns';
  if (name.includes('ghg') || (category.includes('emission') && name.includes('emission'))) return 'ghg';
  if (name.includes('scrap') && name.includes('flash')) return 'scrap';
  if (name.includes('recycl')) return 'recycling';
  if (name.includes('noise') && name.includes('day')) return 'noiseDay';
  if (name.includes('noise') && name.includes('night')) return 'noiseNight';
  if (name.includes('fatal')) return 'fatalities';
  if (name.includes('recordable')) return 'recordables';
  if (isAggregate) return 'concernAggregate';
  if (category.includes('social')) return 'concernCategory';
  return 'other';
}

function parseYear(record) {
  const raw = pick(record, ['year', 'metricYear', 'date'], '');
  const match = String(raw).match(/(?:19|20)\d{2}/);
  return match ? Number(match[0]) : null;
}

function normalizeRecord(record, index) {
  const year = parseYear(record);
  const value = number(pick(record, ['value', 'metricValue', 'amount'], null));
  const targetValue = number(pick(record, ['targetValue', 'target', 'goal'], null));
  const standardValue = number(pick(record, ['standardValue', 'standard'], null));
  const metricName = text(pick(record, ['metricName', 'name', 'metric'], 'Unspecified Metric')).trim() || 'Unspecified Metric';
  const metricCategory = text(pick(record, ['metricCategory', 'category'], 'Other')).trim() || 'Other';
  const type = classifyESGMetric(record);
  return {
    ...record,
    __index: index,
    __year: year,
    __value: value,
    __target: targetValue,
    __standard: standardValue,
    __type: type,
    __name: metricName,
    __category: metricCategory,
    __unit: text(pick(record, ['unit', 'uom'], '')).trim(),
    __valid: year != null && value != null,
  };
}

const seriesNames = {
  ghg: 'GHG Emission Intensity',
  scrap: 'Scrap Flash Waste',
  recycling: 'Waste Recycling',
  noiseDay: 'External Noise – Day',
  noiseNight: 'External Noise – Night',
  fatalities: 'Total Fatalities',
  recordables: 'Total Recordable Cases',
};

const seriesUnits = {
  ghg: 'MT CO₂e / tyre MT',
  scrap: '%',
  recycling: '%',
  noiseDay: 'dB',
  noiseNight: 'dB',
  fatalities: 'cases',
  recordables: 'cases',
};

const lowerIsBetter = new Set(['ghg', 'scrap', 'noiseDay', 'noiseNight', 'fatalities', 'recordables']);
const higherIsBetter = new Set(['recycling']);

function buildSeries(records, type) {
  return records
    .filter((record) => record.__valid && record.__type === type)
    .sort((a, b) => a.__year - b.__year)
    .map((record) => ({
      name: String(record.__year),
      year: record.__year,
      value: record.__value,
      target: record.__target ?? record.__standard,
      unit: record.__unit || seriesUnits[type],
      record,
    }));
}

function latestPoint(series, selectedYear) {
  if (!series.length) return null;
  if (selectedYear !== 'Latest') return series.find((item) => item.year === Number(selectedYear)) || null;
  return series[series.length - 1];
}

function evaluate(type, point) {
  if (!point) return { status: 'missing', met: null, gap: null, color: '#ff5570' };
  const target = number(point.target);
  if (target == null) return { status: 'no-target', met: null, gap: null, color: '#45c8ff' };
  const met = lowerIsBetter.has(type) ? point.value <= target : higherIsBetter.has(type) ? point.value >= target : null;
  const gap = lowerIsBetter.has(type) ? target - point.value : point.value - target;
  return { status: met ? 'met' : 'missed', met, gap, color: met ? '#65e786' : '#ffb82e' };
}

function groupCount(records, field) {
  const map = new Map();
  records.forEach((record) => {
    const key = text(record?.[field] || 'Unknown').trim() || 'Unknown';
    map.set(key, (map.get(key) || 0) + 1);
  });
  return Array.from(map, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

function currentRecordableFromAccidents(accidents) {
  return safeArray(accidents).filter((record) => {
    const haystack = [record?.recordability, record?.classification, record?.severity, record?.incidentType]
      .map(lower)
      .join(' ');
    if (haystack.includes('non-recordable') || haystack.includes('non recordable')) return false;
    return haystack.includes('recordable') || haystack.includes('reportable');
  }).length;
}

function normalizedScore(type, point) {
  if (!point) return 0;
  const target = number(point.target);
  if (target == null) return 100;
  if (target === 0) return point.value === 0 ? 100 : 0;
  if (lowerIsBetter.has(type)) return Math.max(0, Math.min(100, (target / Math.max(point.value, 0.000001)) * 100));
  if (higherIsBetter.has(type)) return Math.max(0, Math.min(100, (point.value / target) * 100));
  return 100;
}

function buildYearCoverage(seriesMap, years) {
  return years.map((year) => ({
    year,
    metrics: Object.keys(seriesMap).map((type) => ({
      type,
      present: seriesMap[type].some((point) => point.year === year),
      value: seriesMap[type].find((point) => point.year === year)?.value ?? null,
    })),
  }));
}

export function getESGFilterOptions(db) {
  const records = safeArray(db?.esgMetrics || db?.esgRecords || db?.records?.esgMetrics).map(normalizeRecord);
  const years = Array.from(new Set(records.map((record) => record.__year).filter(Boolean))).sort((a, b) => b - a);
  return { years };
}

export function buildESGExecutiveModel(db, filters = {}) {
  const raw = safeArray(db?.esgMetrics || db?.esgRecords || db?.records?.esgMetrics);
  const accidents = safeArray(db?.accidents || db?.records?.accidents);
  const records = raw.map(normalizeRecord);
  const valid = records.filter((record) => record.__valid);
  const invalid = records.filter((record) => !record.__valid);
  const selectedYear = filters.year || 'Latest';

  const series = {
    ghg: buildSeries(valid, 'ghg'),
    scrap: buildSeries(valid, 'scrap'),
    recycling: buildSeries(valid, 'recycling'),
    noiseDay: buildSeries(valid, 'noiseDay'),
    noiseNight: buildSeries(valid, 'noiseNight'),
    fatalities: buildSeries(valid, 'fatalities'),
    recordables: buildSeries(valid, 'recordables'),
  };

  const latest = Object.fromEntries(Object.keys(series).map((type) => [type, latestPoint(series[type], selectedYear)]));
  const status = Object.fromEntries(Object.keys(series).map((type) => [type, evaluate(type, latest[type])]));
  const maxYear = Math.max(...valid.map((record) => record.__year), new Date().getFullYear());

  const concernRows = valid.filter((record) => record.__type === 'concernCategory');
  const concernAggregate = valid.filter((record) => record.__type === 'concernAggregate').sort((a, b) => a.__year - b.__year).at(-1) || null;
  const concerns = concernRows
    .map((record) => ({ name: record.__name, value: record.__value, year: record.__year, record }))
    .sort((a, b) => b.value - a.value);
  const concernDetailTotal = concerns.reduce((sum, item) => sum + item.value, 0);
  const concernTotal = concernAggregate?.__value ?? concernDetailTotal;
  const concernDifference = concernTotal - concernDetailTotal;

  const targetTypes = ['ghg', 'scrap', 'recycling', 'noiseDay', 'noiseNight', 'fatalities', 'recordables'];
  const targetResults = targetTypes
    .map((type) => ({
      type,
      name: seriesNames[type],
      point: latest[type],
      status: status[type],
      score: normalizedScore(type, latest[type]),
    }))
    .filter((item) => item.point);
  const targetMet = targetResults.filter((item) => item.status.met === true).length;
  const targetMissed = targetResults.filter((item) => item.status.met === false).length;
  const targetCompliance = targetResults.length ? (targetMet / targetResults.length) * 100 : 0;

  const staleMetrics = targetResults.filter((item) => item.point.year < maxYear - 1);
  const freshnessScore = targetResults.length ? ((targetResults.length - staleMetrics.length) / targetResults.length) * 100 : 0;
  const dataCompleteness = raw.length ? (valid.length / raw.length) * 100 : 0;
  const controlIndex = Math.max(0, Math.min(100, targetCompliance * 0.6 + dataCompleteness * 0.25 + freshnessScore * 0.15));

  const alerts = [];
  targetResults.filter((item) => item.status.met === false).forEach((item) => {
    alerts.push({
      level: 'warning',
      title: `${item.name} misses target`,
      detail: `${fixed(item.point.value, item.type === 'ghg' ? 2 : 1)} ${item.point.unit} vs ${fixed(item.point.target, item.type === 'ghg' ? 2 : 1)} target`,
      records: [item.point.record],
    });
  });
  staleMetrics.forEach((item) => {
    alerts.push({
      level: 'warning',
      title: `${item.name} data is stale`,
      detail: `Latest available year is ${item.point.year}; dashboard max year is ${maxYear}.`,
      records: series[item.type].map((point) => point.record),
    });
  });
  if (concernTotal > 0) alerts.push({
    level: 'attention',
    title: `${compactNumber(concernTotal)} stakeholder concerns recorded`,
    detail: concerns[0] ? `${concerns[0].name} is the largest category (${concerns[0].value}).` : 'Concern categories require review.',
    records: [...concernRows, ...(concernAggregate ? [concernAggregate] : [])],
  });
  if (invalid.length) alerts.push({
    level: 'data',
    title: `${invalid.length} invalid or header row excluded`,
    detail: 'The record remains available in raw data but is not used in calculations.',
    records: invalid,
  });
  if (concernDifference !== 0) alerts.push({
    level: 'data',
    title: 'Stakeholder concern total does not reconcile',
    detail: `Aggregate ${concernTotal}; category detail ${concernDetailTotal}; difference ${concernDifference}.`,
    records: [...concernRows, ...(concernAggregate ? [concernAggregate] : [])],
  });

  const decisionStatus = targetMissed || staleMetrics.length || invalid.length || concernDifference !== 0
    ? { label: 'Attention', color: '#ff5570' }
    : { label: 'On Track', color: '#65e786' };

  const numericYears = Array.from(new Set(valid.map((record) => record.__year))).sort((a, b) => a - b);
  const metricCoverage = Object.keys(series).map((type) => ({
    type,
    name: seriesNames[type],
    count: series[type].length,
    firstYear: series[type][0]?.year ?? null,
    latestYear: series[type].at(-1)?.year ?? null,
    latestValue: series[type].at(-1)?.value ?? null,
    unit: series[type].at(-1)?.unit || seriesUnits[type],
  }));

  const categoryCounts = groupCount(valid, '__category');
  const sourceWorkbooks = groupCount(records, 'sourceWorkbook');
  const officialRecordables = latest.recordables?.value ?? null;
  const operationalRecordables = currentRecordableFromAccidents(accidents);
  const officialFatalities = latest.fatalities?.value ?? null;

  const zeroFatalityStreak = [...series.fatalities]
    .sort((a, b) => b.year - a.year)
    .reduce((state, point) => {
      if (!state.active) return state;
      if (point.value === 0) return { active: true, count: state.count + 1, start: point.year };
      return { ...state, active: false };
    }, { active: true, count: 0, start: null });

  return {
    filters: { year: selectedYear, scope: filters.scope || 'Full History' },
    rawCount: raw.length,
    validCount: valid.length,
    invalidCount: invalid.length,
    maxYear,
    years: numericYears,
    series,
    latest,
    status,
    targetResults,
    targetMet,
    targetMissed,
    targetCompliance,
    freshnessScore,
    dataCompleteness,
    controlIndex,
    decisionStatus,
    staleMetrics,
    concerns,
    concernTotal,
    concernDetailTotal,
    concernDifference,
    metricCoverage,
    yearCoverage: buildYearCoverage(series, numericYears),
    categoryCounts,
    sourceWorkbooks,
    alerts,
    safetyReconciliation: {
      officialFatalities,
      officialRecordables,
      operationalRecordables,
      operationalIncidentCount: accidents.length,
      reconciled: officialRecordables == null || officialRecordables === operationalRecordables,
    },
    zeroFatalityStreak,
    source: {
      all: records,
      valid,
      invalid,
      accidents,
      concernRows,
      concernAggregate: concernAggregate ? [concernAggregate] : [],
    },
  };
}
