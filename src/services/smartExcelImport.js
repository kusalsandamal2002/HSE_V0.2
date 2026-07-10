
import * as XLSX from 'xlsx';

const PROFILE_KEY = 'hse_v033_excel_mapping_profiles';
const SUPPORTED_TYPES = ['accident', 'training', 'esg'];

const ACCIDENT_SCHEMA = {
  department: ['department', 'dept', 'division', 'section'],
  shift: ['shift', 'work shift'],
  employeeName: ['name', 'employee name', 'injured person', 'person name'],
  employeeNo: ['emp no', 'employee no', 'employee number', 'epf no', 'staff no'],
  accidentDate: ['date', 'accident date', 'incident date'],
  accidentDescription: ['accidents', 'accident', 'incident', 'incident description', 'what happened', 'description'],
  lineMachine: ['line machine', 'line / machine', 'line', 'machine', 'workstation'],
  accidentType: ['accident type', 'incident type', 'classification'],
  bodyPart: ['injury type', 'body part', 'injured body part'],
  rootCause: ['root cause', 'cause', 'immediate root cause'],
  correctiveAction: ['ca', 'corrective action', 'action', 'corrective preventive action'],
  accidentTime: ['time', 'accident time', 'incident time'],
  lostTimeHours: ['lost time', 'lost hours', 'lost time hours'],
  monthlyLostTime: ['monthly h', 'monthly hours', 'monthly lost hours'],
  quarterlyLostTime: ['quaterly h', 'quarterly h', 'quarterly hours', 'quarterly lost hours'],
  caStatus: ['status of the ca', 'ca status', 'action status', 'status']
};

const TRAINING_SCHEMA = {
  trainingDate: ['date', 'training date', 'session date'],
  trainingTopic: ['training', 'training topic', 'topic', 'course', 'session'],
  trainingHours: ['training hours', 'duration', 'hours', 'training duration'],
  participantCount: ['no of participants', 'number of participants', 'participants', 'participant count', 'attendance']
};

const FLAT_ESG_SCHEMA = {
  year: ['year', 'reporting year'],
  metricName: ['metric', 'metric name', 'indicator', 'kpi'],
  value: ['value', 'actual', 'result'],
  unit: ['unit', 'uom'],
  targetValue: ['target', 'target value'],
  standardValue: ['standard', 'limit', 'legal limit'],
  period: ['period', 'month', 'quarter'],
  location: ['location', 'site'],
  department: ['department', 'owner department']
};

function text(value) {
  return value === null || value === undefined ? '' : String(value).trim();
}

function normalize(value) {
  return text(value)
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/\bno\.\b/g, ' no ')
    .replace(/\bnum(ber)?\b/g, ' no ')
    .replace(/\bhrs?\b/g, ' hours ')
    .replace(/\bemp(LOYEE)?\b/g, ' employee ')
    .replace(/\bquaterly\b/g, ' quarterly ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokens(value) {
  return new Set(normalize(value).split(' ').filter(Boolean));
}

function levenshtein(a, b) {
  const x = normalize(a);
  const y = normalize(b);
  if (x === y) return 0;
  if (!x.length) return y.length;
  if (!y.length) return x.length;
  const previous = Array.from({ length: y.length + 1 }, (_, index) => index);
  for (let i = 1; i <= x.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= y.length; j += 1) {
      current[j] = Math.min(
        current[j - 1] + 1,
        previous[j] + 1,
        previous[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)
      );
    }
    for (let j = 0; j < current.length; j += 1) previous[j] = current[j];
  }
  return previous[y.length];
}

function similarity(a, b) {
  const x = normalize(a);
  const y = normalize(b);
  if (!x || !y) return 0;
  if (x === y) return 1;
  if (x.includes(y) || y.includes(x)) return 0.92;
  const xTokens = tokens(x);
  const yTokens = tokens(y);
  const intersection = [...xTokens].filter((item) => yTokens.has(item)).length;
  const union = new Set([...xTokens, ...yTokens]).size || 1;
  const jaccard = intersection / union;
  const edit = 1 - levenshtein(x, y) / Math.max(x.length, y.length, 1);
  return Math.max(0, Math.min(1, jaccard * 0.68 + edit * 0.32));
}

function bestAliasScore(header, aliases = []) {
  return aliases.reduce((best, alias) => Math.max(best, similarity(header, alias)), 0);
}

function findHeaderAndMapping(rows, schema, options = {}) {
  const maxRows = Math.min(rows.length, options.maxRows || 35);
  let best = { rowIndex: -1, score: 0, mappings: [] };

  for (let rowIndex = 0; rowIndex < maxRows; rowIndex += 1) {
    const row = rows[rowIndex] || [];
    const usedFields = new Set();
    const mappings = [];
    let scoreTotal = 0;

    row.forEach((header, columnIndex) => {
      if (!text(header)) return;
      let selected = null;

      Object.entries(schema).forEach(([field, aliases]) => {
        if (usedFields.has(field)) return;
        const score = bestAliasScore(header, aliases);
        if (!selected || score > selected.score) selected = { field, score };
      });

      if (selected && selected.score >= 0.53) {
        usedFields.add(selected.field);
        mappings.push({
          sourceHeader: text(header),
          sourceColumn: columnIndex,
          targetField: selected.field,
          confidence: selected.score
        });
        scoreTotal += selected.score;
      }
    });

    const coverage = mappings.length / Math.max(1, Object.keys(schema).length);
    const exactness = mappings.length ? scoreTotal / mappings.length : 0;
    const score = coverage * 0.62 + exactness * 0.38;

    if (score > best.score) best = { rowIndex, score, mappings };
  }

  return best;
}

function sheetRows(workbook, sheetName) {
  const sheet = workbook.Sheets[sheetName];
  return XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: null,
    raw: false,
    blankrows: true
  });
}

function allWorkbookText(workbook, limit = 5000) {
  const parts = [];
  workbook.SheetNames.forEach((sheetName) => {
    const rows = sheetRows(workbook, sheetName);
    rows.slice(0, 120).forEach((row) => {
      row.slice(0, 30).forEach((cell) => {
        if (parts.join(' ').length < limit && text(cell)) parts.push(text(cell));
      });
    });
  });
  return normalize(parts.join(' '));
}

function workbookSignature(workbook) {
  const sheetNames = workbook.SheetNames.map(normalize).sort().join('|');
  const headers = workbook.SheetNames.map((sheetName) => {
    const rows = sheetRows(workbook, sheetName);
    return rows
      .slice(0, 20)
      .flat()
      .filter((cell) => text(cell))
      .slice(0, 40)
      .map(normalize)
      .join(',');
  }).join('|');
  return hashString(`${sheetNames}::${headers}`);
}

function loadProfiles() {
  try {
    return JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

export function rememberMappingProfile(analysis) {
  if (!analysis?.signature || !analysis?.detectedType || !SUPPORTED_TYPES.includes(analysis.detectedType)) return;
  const profiles = loadProfiles();
  profiles[analysis.signature] = {
    detectedType: analysis.detectedType,
    mappings: analysis.mappings || [],
    workbookProfile: analysis.workbookProfile || '',
    savedAt: new Date().toISOString()
  };
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profiles));
}

function detectWorkbook(workbook) {
  const names = workbook.SheetNames.map(normalize);
  const body = allWorkbookText(workbook);

  const accidentSheet = workbook.SheetNames.find((name) => normalize(name) === 'data') || workbook.SheetNames[0];
  const accidentMap = findHeaderAndMapping(sheetRows(workbook, accidentSheet), ACCIDENT_SCHEMA);
  const trainingMap = Math.max(
    ...workbook.SheetNames.map((name) => findHeaderAndMapping(sheetRows(workbook, name), TRAINING_SCHEMA).score),
    0
  );
  const flatEsgMap = Math.max(
    ...workbook.SheetNames.map((name) => findHeaderAndMapping(sheetRows(workbook, name), FLAT_ESG_SCHEMA).score),
    0
  );

  let accidentScore = accidentMap.score;
  if (names.includes('data')) accidentScore += 0.20;
  if (names.some((name) => name.includes('root cause'))) accidentScore += 0.08;
  if (names.some((name) => name.includes('medical expense'))) accidentScore += 0.08;
  if (body.includes('accident analysis')) accidentScore += 0.08;

  let trainingScore = trainingMap;
  if (body.includes('training hours') && body.includes('participants')) trainingScore += 0.20;

  let esgScore = flatEsgMap * 0.45;
  const esgSignals = [
    'ghg emmission',
    'ghg emission',
    'waste recycling',
    'scrap flash waste',
    'noise level',
    'total fatalities',
    'recordable cases',
    'stakeholder concerns'
  ];
  esgScore += esgSignals.filter((signal) => body.includes(signal)).length * 0.10;

  const candidates = [
    { type: 'accident', score: Math.min(1, accidentScore) },
    { type: 'training', score: Math.min(1, trainingScore) },
    { type: 'esg', score: Math.min(1, esgScore) }
  ].sort((a, b) => b.score - a.score);

  return {
    detectedType: candidates[0].score >= 0.52 ? candidates[0].type : 'unknown',
    confidence: candidates[0].score,
    candidates
  };
}

function hashString(input) {
  let hash = 2166136261;
  const value = String(input || '');
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

async function sha256(arrayBuffer) {
  if (globalThis.crypto?.subtle) {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', arrayBuffer);
    return [...new Uint8Array(digest)].map((value) => value.toString(16).padStart(2, '0')).join('');
  }
  return hashString(Array.from(new Uint8Array(arrayBuffer)).join(','));
}

function parseDate(value) {
  if (!value) return '';
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed) {
      return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
    }
  }

  const raw = text(value).replace(/\s+/g, ' ');
  const ymd = raw.match(/\b(20\d{2})[.\-/](\d{1,2})[.\-/](\d{1,2})\b/);
  if (ymd) return `${ymd[1]}-${String(ymd[2]).padStart(2, '0')}-${String(ymd[3]).padStart(2, '0')}`;

  const dmy = raw.match(/\b(\d{1,2})[.\-/](\d{1,2})[.\-/](20\d{2})\b/);
  if (dmy) return `${dmy[3]}-${String(dmy[2]).padStart(2, '0')}-${String(dmy[1]).padStart(2, '0')}`;

  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
  }
  return '';
}

function parseTime(value) {
  const raw = text(value).toLowerCase().replace(/\s+/g, '');
  if (!raw) return '';
  const match = raw.match(/(\d{1,2})[.:](\d{2})(am|pm)?/);
  if (!match) return '';
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  if (match[3] === 'pm' && hour < 12) hour += 12;
  if (match[3] === 'am' && hour === 12) hour = 0;
  if (hour > 23 || minute > 59) return '';
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function parseDurationHours(value) {
  if (value === 0 || value === '0') return 0;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const raw = normalize(value);
  if (!raw) return null;

  let total = 0;
  const hourMatch = raw.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hour)/);
  const minuteMatch = raw.match(/(\d+(?:\.\d+)?)\s*(?:m|min|minute)/);
  if (hourMatch) total += Number(hourMatch[1]);
  if (minuteMatch) total += Number(minuteMatch[1]) / 60;

  if (!hourMatch && !minuteMatch) {
    const direct = Number(raw);
    if (Number.isFinite(direct)) return direct;
    return null;
  }
  return Number(total.toFixed(4));
}

function parseNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const cleaned = text(value).replace(/,/g, '').replace(/[^0-9.+-]/g, '');
  const numeric = Number(cleaned);
  return Number.isFinite(numeric) ? numeric : null;
}

function normalizeDepartment(value) {
  const raw = normalize(value);
  if (!raw) return '';
  if (raw.includes('finish') || raw.includes('finsh') || raw.includes('fg store') || raw.includes('stores fg')) return 'Stores - FG';
  if (raw.includes('raw material') || raw.includes('rm store') || raw.includes('stores rm')) return 'Stores - RM';
  if (raw.includes('mold') && raw.includes('engineering')) return 'Engineering - Mold';
  if (raw === 'mold' || raw.includes('mold department')) return 'Mold';
  if (raw.includes('maintenance')) return 'Engineering - Maintenance';
  if (raw.includes('production')) return 'Production';
  if (raw === 'qc' || raw.includes('quality')) return 'QC';
  if (raw.includes('r and t') || raw.includes('r t')) return 'R&T';
  if (raw.includes('engineering')) return 'Engineering';
  return text(value);
}

function normalizeShift(value) {
  const raw = normalize(value);
  if (['day', 'general'].includes(raw)) return raw === 'day' ? 'Day' : 'General';
  if (raw === 'night') return 'Night';
  if (['a', 'b'].includes(raw)) return raw.toUpperCase();
  return '';
}

function normalizeCaStatus(value) {
  const raw = normalize(value);
  if (raw.includes('complete') || raw.includes('closed') || raw.includes('verified')) return 'Completed';
  if (raw.includes('progress')) return 'In Progress';
  if (raw.includes('overdue')) return 'Overdue';
  if (raw.includes('cancel')) return 'Cancelled';
  return raw ? 'Open' : 'Open';
}

function classifyAccidentType(value) {
  const raw = normalize(value);
  if (raw.includes('first aid') || raw.includes('1st aid')) {
    return {
      accidentType: 'First Aid',
      treatmentLevel: 'First Aid',
      recordability: 'First Aid Only',
      severitySource: 'Source classification'
    };
  }
  if (raw.includes('reportable')) {
    return {
      accidentType: 'Reportable Injury',
      treatmentLevel: 'Medical Treatment',
      recordability: 'Reportable',
      severitySource: 'Source classification'
    };
  }
  if (raw.includes('medical')) {
    return {
      accidentType: 'Medical Treatment',
      treatmentLevel: 'Medical Treatment',
      recordability: 'Non-recordable',
      severitySource: 'Source classification'
    };
  }
  return {
    accidentType: text(value) || 'Other',
    treatmentLevel: 'Not Applicable',
    recordability: 'Non-recordable',
    severitySource: 'Not provided'
  };
}

function inferInjuryType(description, bodyPart) {
  const value = normalize(`${description} ${bodyPart}`);
  if (value.includes('vapour') || value.includes('chemical') || value.includes('xylene') || value.includes('thinner')) return 'Chemical Exposure';
  if (value.includes('eye')) return 'Eye Injury';
  if (value.includes('burn')) return 'Burn';
  if (value.includes('fracture') || value.includes('broken')) return 'Fracture';
  if (value.includes('sprain') || value.includes('strain')) return 'Sprain / Strain';
  if (value.includes('crush') || value.includes('caught') || value.includes('entag')) return 'Crush Injury';
  if (value.includes('cut') || value.includes('finger') || value.includes('hand')) return 'Cut / Laceration';
  if (value.includes('hit') || value.includes('fallen') || value.includes('fall')) return 'Bruise / Contusion';
  return 'Other';
}

function inferRootCause(rawCause) {
  const value = normalize(rawCause);
  if (value.includes('not wearing ppe') || value.includes('ppe')) {
    return { category: 'PPE Non-compliance', subCategory: 'Not wearing PPE' };
  }
  if (value.includes('machine') || value.includes('equipment') || value.includes('mal function') || value.includes('rail track')) {
    return { category: 'Machine / Equipment Fault', subCategory: 'Other' };
  }
  if (value.includes('unsafe work environment') || value.includes('trip') || value.includes('housekeeping')) {
    return { category: 'Unsafe Condition', subCategory: 'Housekeeping issue' };
  }
  if (value.includes('tool') || value.includes('hammer')) {
    return { category: 'Tool / Material Issue', subCategory: 'Defective tool' };
  }
  if (value.includes('handle') || value.includes('loading') || value.includes('manual')) {
    return { category: 'Unsafe Act', subCategory: 'Manual handling issue' };
  }
  if (value.includes('unsafe act') || value.includes('improper')) {
    return { category: 'Unsafe Act', subCategory: 'Other' };
  }
  return { category: 'Other', subCategory: 'Other' };
}

function mapRow(row, mappings) {
  const result = {};
  mappings.forEach((mapping) => {
    result[mapping.targetField] = row[mapping.sourceColumn];
  });
  return result;
}

function sourceKey(prefix, parts) {
  return `${prefix}:${hashString(parts.map((part) => normalize(part)).join('|'))}`;
}

function yearFromDate(date) {
  return date ? Number(String(date).slice(0, 4)) || null : null;
}

function monthFromDate(date) {
  return date ? Number(String(date).slice(5, 7)) || null : null;
}

function parseAccidentWorkbook(workbook, context) {
  const dataSheetName = workbook.SheetNames.find((name) => normalize(name) === 'data')
    || workbook.SheetNames.find((name) => normalize(name).includes('accident'))
    || workbook.SheetNames[0];

  const rows = sheetRows(workbook, dataSheetName);
  const detected = findHeaderAndMapping(rows, ACCIDENT_SCHEMA);
  const mappings = detected.mappings;

  const accidents = [];
  const correctiveActions = [];
  const reviewRecords = [];
  const warnings = [];
  const errors = [];

  rows.slice(detected.rowIndex + 1).forEach((row, offset) => {
    const sourceRow = detected.rowIndex + 2 + offset;
    const mapped = mapRow(row, mappings);
    const date = parseDate(mapped.accidentDate);
    const description = text(mapped.accidentDescription);
    const employeeName = text(mapped.employeeName);
    const employeeNo = text(mapped.employeeNo);

    if (!date && !description && !employeeName) return;

    const qualityIssues = [];
    if (!date) qualityIssues.push('Accident date could not be read.');
    if (!description) qualityIssues.push('Accident description is missing.');
    if (!employeeName) qualityIssues.push('Employee name is missing.');

    const classified = classifyAccidentType(mapped.accidentType);
    const bodyPart = text(mapped.bodyPart) || 'Not Applicable';
    const rootCause = inferRootCause(mapped.rootCause);
    const lostHours = parseDurationHours(mapped.lostTimeHours);
    const caStatus = normalizeCaStatus(mapped.caStatus);
    const key = sourceKey('accident', [date, employeeNo || employeeName, text(mapped.lineMachine) || description.slice(0, 80)]);

    const accident = {
      sourceImportKey: key,
      sourceFileName: context.fileName,
      sourceFileHash: context.fileHash,
      sourceWorkbookProfile: 'LAUGFS Accident Summary',
      sourceSheet: dataSheetName,
      sourceRow,
      importConfidence: Number(detected.score.toFixed(4)),
      importQualityStatus: qualityIssues.length ? 'Review Required' : 'Verified',
      importQualityIssues: qualityIssues,
      caseId: `XLS-ACC-${yearFromDate(date) || 'UNK'}-${key.split(':')[1].slice(0, 6).toUpperCase()}`,
      incidentCategory: 'Workplace Injury',
      recordability: classified.recordability,
      department: normalizeDepartment(mapped.department),
      sourceDepartment: text(mapped.department),
      shift: normalizeShift(mapped.shift),
      sourceShift: text(mapped.shift),
      location: 'Main Site',
      accidentDate: date,
      accidentTime: parseTime(mapped.accidentTime),
      lineMachine: text(mapped.lineMachine),
      exactLocation: text(mapped.lineMachine),
      employeeName,
      employeeNo,
      empNo: employeeNo,
      date,
      incidentDate: date,
      accidentType: classified.accidentType,
      injuryType: inferInjuryType(description, bodyPart),
      bodyPart,
      treatmentLevel: classified.treatmentLevel,
      lostTimeHours: lostHours ?? 0,
      lostHours: lostHours ?? 0,
      lostTimeClassification: 'Not an LTI',
      isLti: false,
      accidentDescription: description,
      incidentDescription: description,
      accidents: description,
      incidentTime: parseTime(mapped.accidentTime),
      time: text(mapped.accidentTime),
      lineOrMachine: text(mapped.lineMachine),
      immediateCause: text(mapped.rootCause),
      rootCause: text(mapped.rootCause),
      rootCauseCategory: rootCause.category,
      rootCauseSubCategory: rootCause.subCategory,
      correctiveAction: text(mapped.correctiveAction),
      preventiveAction: '',
      actionOwner: '',
      targetDate: '',
      caStatus,
      status: caStatus,
      verificationStatus: caStatus === 'Completed' ? 'Verified' : 'Pending',
      approvalStatus: 'Imported - Pending Review',
      severity: '0',
      likelihood: '0',
      riskScore: 0,
      riskLevel: 'Not Rated',
      riskAssessmentStatus: 'Not Assessed in Source',
      remarks: `Imported from ${context.fileName}, ${dataSheetName} row ${sourceRow}.`
    };

    if (qualityIssues.length) reviewRecords.push({ table: 'accidents', record: accident, issues: qualityIssues });
    accidents.push(accident);

    if (text(mapped.correctiveAction)) {
      const actionKey = sourceKey('capa', [key]);
      correctiveActions.push({
        sourceImportKey: actionKey,
        sourceFileName: context.fileName,
        sourceFileHash: context.fileHash,
        sourceWorkbookProfile: 'LAUGFS Accident Summary',
        sourceSheet: dataSheetName,
        sourceRow,
        actionId: `XLS-CA-${yearFromDate(date) || 'UNK'}-${actionKey.split(':')[1].slice(0, 6).toUpperCase()}`,
        sourceModule: 'Accident',
        sourceRecordId: accident.caseId,
        caseId: accident.caseId,
        actionDescription: text(mapped.correctiveAction),
        actionOwner: '',
        department: accident.department,
        targetDate: '',
        caStatus,
        status: caStatus,
        verificationStatus: caStatus === 'Completed' ? 'Verified' : 'Pending',
        closedDate: '',
        actionClass: 'Individual CAPA',
        importQualityStatus: 'Verified',
        remarks: `Imported from ${context.fileName}, ${dataSheetName} row ${sourceRow}.`
      });
    }
  });

  const medicalExpenses = parseMedicalExpenseSheet(workbook, context, accidents);

  const expectedAccidentCount = parseSummaryCount(workbook);
  if (expectedAccidentCount !== null && expectedAccidentCount !== accidents.length) {
    warnings.push(`Accident summary reports ${expectedAccidentCount} cases, while ${accidents.length} detailed rows were detected.`);
  }

  if (detected.score < 0.82) {
    warnings.push(`Accident header mapping confidence is ${(detected.score * 100).toFixed(1)}%. Review the mapping before import.`);
  }
  if (!accidents.length) errors.push('No detailed accident rows were detected.');

  return {
    workbookProfile: 'LAUGFS Accident Summary',
    mappings,
    records: { accidents, correctiveActions, medicalExpenses },
    reviewRecords,
    warnings,
    errors,
    diagnostics: {
      detailedAccidents: accidents.length,
      correctiveActions: correctiveActions.length,
      medicalExpenseRows: medicalExpenses.length,
      expectedAccidentCount
    }
  };
}

function findYearInRows(rows, fallbackYear) {
  for (const row of rows) {
    for (const cell of row) {
      const match = text(cell).match(/\b(20\d{2})\b/);
      if (match) return Number(match[1]);
    }
  }
  return fallbackYear || new Date().getFullYear();
}

function parseMedicalExpenseSheet(workbook, context, accidents) {
  const sheetName = workbook.SheetNames.find((name) => normalize(name).includes('medical expense'));
  if (!sheetName) return [];
  const rows = sheetRows(workbook, sheetName);
  const defaultYear = findYearInRows(rows, Math.max(...accidents.map((record) => record.year || yearFromDate(record.accidentDate) || 0), 0));
  const records = [];
  let mode = '';

  rows.forEach((row, index) => {
    const first = normalize(row[0]);
    const second = normalize(row[1]);

    if (second === 'month') {
      mode = 'month';
      return;
    }
    if (second === 'department') {
      mode = 'department';
      return;
    }

    const label = text(row[1]);
    const amount = parseNumber(row[2]);
    if (!label || amount === null) return;

    if (mode === 'month' && /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)$/i.test(label)) {
      const monthIndex = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec']
        .indexOf(label.slice(0, 3).toLowerCase()) + 1;
      const key = sourceKey('medical-month', [defaultYear, monthIndex]);
      records.push({
        sourceImportKey: key,
        expenseId: `XLS-MED-${defaultYear}-${String(monthIndex).padStart(2, '0')}`,
        sourceFileName: context.fileName,
        sourceFileHash: context.fileHash,
        sourceWorkbookProfile: 'LAUGFS Accident Summary',
        sourceSheet: sheetName,
        sourceRow: index + 1,
        year: defaultYear,
        month: monthIndex,
        period: label.slice(0, 3),
        department: 'All Departments',
        expenseScope: 'Monthly Total',
        amountLkr: amount,
        amount,
        dataSource: context.fileName,
        remarks: `Monthly medical expenditure imported from ${sheetName}.`
      });
    }

    if (mode === 'department') {
      const department = normalizeDepartment(label);
      const key = sourceKey('medical-department', [defaultYear, department]);
      records.push({
        sourceImportKey: key,
        expenseId: `XLS-MED-DEPT-${defaultYear}-${key.split(':')[1].slice(0, 6).toUpperCase()}`,
        sourceFileName: context.fileName,
        sourceFileHash: context.fileHash,
        sourceWorkbookProfile: 'LAUGFS Accident Summary',
        sourceSheet: sheetName,
        sourceRow: index + 1,
        year: defaultYear,
        month: '',
        period: 'YTD',
        department,
        expenseScope: 'Department Allocation',
        amountLkr: amount,
        amount,
        dataSource: context.fileName,
        remarks: `Department medical allocation imported from ${sheetName}.`
      });
    }
  });

  return records;
}

function parseSummaryCount(workbook) {
  const sheetName = workbook.SheetNames.find((name) => normalize(name) === 'accidents');
  if (!sheetName) return null;
  const rows = sheetRows(workbook, sheetName);
  let total = 0;
  let found = false;

  rows.slice(0, 10).forEach((row) => {
    const label = normalize(row[0]);
    const value = parseNumber(row[1]);
    if ((label.includes('first aid') || label.includes('medical') || label.includes('reportable')) && value !== null) {
      total += value;
      found = true;
    }
  });

  return found ? total : null;
}

function classifyTraining(topic) {
  const value = normalize(topic);
  if (value.includes('drill')) return { category: 'Emergency Response', type: 'Drill' };
  if (value.includes('fire')) return { category: 'Fire Safety', type: 'Practical' };
  if (value.includes('chemical') || value.includes('spill') || value.includes('sds')) return { category: 'Chemical Handling', type: 'Classroom' };
  if (value.includes('ppe')) return { category: 'PPE Training', type: 'Classroom' };
  if (value.includes('loto') || value.includes('forklift') || value.includes('machine') || value.includes('tire safety')) return { category: 'Machine Safety', type: 'Practical' };
  if (value.includes('iso 14001') || value.includes('waste') || value.includes('ghg') || value.includes('environment')) return { category: 'Environmental Awareness', type: 'Classroom' };
  if (value.includes('induction')) return { category: 'Safety Induction', type: 'Classroom' };
  if (value.includes('emergency') || value.includes('first aid')) return { category: 'Emergency Response', type: 'Practical' };
  return { category: 'Other', type: 'Classroom' };
}

function parseTrainingWorkbook(workbook, context) {
  let bestSheet = workbook.SheetNames[0];
  let best = { score: 0, rowIndex: -1, mappings: [] };

  workbook.SheetNames.forEach((sheetName) => {
    const candidate = findHeaderAndMapping(sheetRows(workbook, sheetName), TRAINING_SCHEMA);
    if (candidate.score > best.score) {
      best = candidate;
      bestSheet = sheetName;
    }
  });

  const rows = sheetRows(workbook, bestSheet);
  const trainings = [];
  const reviewRecords = [];
  const warnings = [];
  const errors = [];

  rows.slice(best.rowIndex + 1).forEach((row, offset) => {
    const sourceRow = best.rowIndex + 2 + offset;
    const mapped = mapRow(row, best.mappings);
    const date = parseDate(mapped.trainingDate);
    const topic = text(mapped.trainingTopic);
    const hours = parseDurationHours(mapped.trainingHours);
    const participantCount = parseNumber(mapped.participantCount);

    if (!date && !topic && hours === null && participantCount === null) return;

    const qualityIssues = [];
    if (!date) qualityIssues.push('Training date could not be read.');
    if (!topic) qualityIssues.push('Training topic is missing.');
    if (hours === null || hours <= 0) qualityIssues.push('Training duration is missing or invalid.');
    if (participantCount === null || participantCount < 0) qualityIssues.push('Participant count is missing or invalid.');

    const classification = classifyTraining(topic);
    const key = sourceKey('training', [date, topic]);

    const record = {
      sourceImportKey: key,
      sourceFileName: context.fileName,
      sourceFileHash: context.fileHash,
      sourceWorkbookProfile: 'LAUGFS Training Register',
      sourceSheet: bestSheet,
      sourceRow,
      importConfidence: Number(best.score.toFixed(4)),
      importQualityStatus: qualityIssues.length ? 'Review Required' : 'Verified',
      importQualityIssues: qualityIssues,
      trainingId: `XLS-TRN-${yearFromDate(date) || 'UNK'}-${key.split(':')[1].slice(0, 6).toUpperCase()}`,
      trainingDate: date,
      date,
      trainingTopic: topic,
      training: topic,
      trainingCategory: classification.category,
      trainingType: classification.type,
      trainingHours: hours ?? 0,
      hours: hours ?? 0,
      participantCount: participantCount ?? 0,
      totalManHours: Number(((hours ?? 0) * (participantCount ?? 0)).toFixed(4)),
      trainerName: '',
      trainerType: 'Internal',
      department: 'All Departments',
      location: 'Main Site',
      targetAudience: '',
      attendanceStatus: 'Completed',
      effectivenessCheck: 'Pending',
      dataScope: 'Company-wide',
      remarks: `Imported from ${context.fileName}, ${bestSheet} row ${sourceRow}.`
    };

    trainings.push(record);
    if (qualityIssues.length) reviewRecords.push({ table: 'trainings', record, issues: qualityIssues });
  });

  if (best.score < 0.82) warnings.push(`Training mapping confidence is ${(best.score * 100).toFixed(1)}%.`);
  if (!trainings.length) errors.push('No training records were detected.');

  return {
    workbookProfile: 'LAUGFS Training Register',
    mappings: best.mappings,
    records: { trainings },
    reviewRecords,
    warnings,
    errors,
    diagnostics: {
      trainingRows: trainings.length,
      reviewRows: reviewRecords.length
    }
  };
}

function parseYearAndPeriod(value) {
  const raw = text(value);
  const yearMatch = raw.match(/\b(20\d{2}|19\d{2})\b/);
  const year = yearMatch ? Number(yearMatch[1]) : null;
  if (!year) return { year: null, period: '' };

  const monthMatch = raw.match(/up\s*to\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i);
  if (monthMatch) return { year, period: `YTD ${monthMatch[1].slice(0, 3)}` };
  if (/up\s*to\s*now/i.test(raw)) return { year, period: 'Up to Now' };
  return { year, period: 'Annual' };
}

function targetStatus(value, target, direction = 'min') {
  if (value === null || target === null) return 'No Target';
  if (direction === 'max') return value >= target ? 'On Track' : 'Below Target';
  return value <= target ? 'On Track' : 'Above Target';
}

function makeEsgRecord(context, data) {
  const calculatedTargetStatus = targetStatus(
    data.value,
    data.targetValue ?? null,
    data.targetDirection || 'min'
  );
  const key = sourceKey('esg', [
    data.metricName,
    data.year,
    data.period,
    data.location,
    data.concernCategory
  ]);

  return {
    sourceImportKey: key,
    sourceFileName: context.fileName,
    sourceFileHash: context.fileHash,
    sourceWorkbookProfile: 'LAUGFS ESG Metrics',
    sourceSheet: data.sourceSheet,
    sourceRow: data.sourceRow,
    metricId: `XLS-ESG-${data.year || 'UNK'}-${key.split(':')[1].slice(0, 7).toUpperCase()}`,
    metricCategory: data.metricCategory,
    metricName: data.metricName,
    year: data.year,
    period: data.period,
    month: data.period,
    value: data.value,
    unit: data.unit,
    targetValue: data.targetValue ?? '',
    standardValue: data.standardValue ?? '',
    targetDirection: data.targetDirection || 'min',
    targetStatus: calculatedTargetStatus,
    location: data.location || 'Main Site',
    department: data.department || 'All Departments',
    dataSource: context.fileName,
    owner: '',
    evidenceRef: '',
    actionRequired: ['Above Target', 'Below Target'].includes(calculatedTargetStatus) ? 'Yes' : 'No',
    actionNote: '',
    concernCategory: data.concernCategory || '',
    isAggregate: Boolean(data.isAggregate),
    importQualityStatus: 'Verified',
    remarks: `Imported from ${context.fileName}, ${data.sourceSheet} row ${data.sourceRow}.`
  };
}

function findRowsByLabel(rows, needles) {
  const normalizedNeedles = needles.map(normalize);
  const found = [];
  rows.forEach((row, index) => {
    const joined = normalize(row.filter((cell) => text(cell)).join(' '));
    if (normalizedNeedles.some((needle) => joined.includes(needle))) found.push(index);
  });
  return found;
}

function parseTwoColumnBlock(rows, headerIndex, stopIndex) {
  const records = [];
  for (let index = headerIndex + 1; index < Math.min(stopIndex, rows.length); index += 1) {
    const label = rows[index]?.[0];
    const value = parseNumber(rows[index]?.[1]);
    if (!text(label) || value === null) continue;
    const period = parseYearAndPeriod(label);
    if (!period.year) continue;
    records.push({ rowIndex: index, year: period.year, period: period.period, value });
  }
  return records;
}

function parseEsgWorkbook(workbook, context) {
  const sheetName = workbook.SheetNames[0];
  const rows = sheetRows(workbook, sheetName);
  const records = [];
  const warnings = [];
  const errors = [];
  const mappings = [];

  const ghgHeaders = findRowsByLabel(rows, ['ghg emmission', 'ghg emission']);
  const scrapHeaders = findRowsByLabel(rows, ['scrapped flash waste', 'scrap flash waste']);
  const recyclingHeaders = findRowsByLabel(rows, ['waste recycling']);
  const noiseHeaders = findRowsByLabel(rows, ['day time standard night time standard']);
  const fatalityHeaders = findRowsByLabel(rows, ['tf total fatalities', 'total fatalities']);
  const recordableHeaders = findRowsByLabel(rows, ['ts total recordable cases', 'total recordable cases']);
  const concernHeaders = findRowsByLabel(rows, ['category no of concerns']);

  function nextHeaderAfter(index) {
    const candidates = [
      ...ghgHeaders,
      ...scrapHeaders,
      ...recyclingHeaders,
      ...noiseHeaders,
      ...fatalityHeaders,
      ...recordableHeaders,
      ...concernHeaders,
      rows.length
    ].filter((value) => value > index);
    return Math.min(...candidates);
  }

  function targetNear(headerIndex, labelNeedle) {
    const stop = nextHeaderAfter(headerIndex);
    for (let index = headerIndex + 1; index < stop; index += 1) {
      if (normalize(rows[index]?.[0]).includes(normalize(labelNeedle))) {
        return parseNumber(rows[index]?.[1]);
      }
    }
    return null;
  }

  if (ghgHeaders.length) {
    const header = ghgHeaders[0];
    const target = targetNear(header, 'target');
    parseTwoColumnBlock(rows, header, nextHeaderAfter(header)).forEach((item) => {
      records.push(makeEsgRecord(context, {
        sourceSheet: sheetName,
        sourceRow: item.rowIndex + 1,
        metricCategory: 'Environmental',
        metricName: 'GHG Emission',
        year: item.year,
        period: item.period,
        value: item.value,
        unit: 'CO2e / tyre MT',
        targetValue: target,
        targetDirection: 'min'
      }));
    });
    mappings.push({ sourceHeader: text(rows[header]?.[1]), targetField: 'GHG Emission', confidence: 1 });
  }

  if (scrapHeaders.length) {
    const header = scrapHeaders[0];
    const target = targetNear(header, 'target');
    parseTwoColumnBlock(rows, header, nextHeaderAfter(header)).forEach((item) => {
      records.push(makeEsgRecord(context, {
        sourceSheet: sheetName,
        sourceRow: item.rowIndex + 1,
        metricCategory: 'Environmental',
        metricName: 'Scrapped Flash Waste Reduction',
        year: item.year,
        period: item.period,
        value: item.value,
        unit: '%',
        targetValue: target,
        targetDirection: 'min'
      }));
    });
    mappings.push({ sourceHeader: text(rows[header]?.[1]), targetField: 'Scrapped Flash Waste Reduction', confidence: 1 });
  }

  if (recyclingHeaders.length) {
    const header = recyclingHeaders[0];
    const target = targetNear(header, 'target');
    parseTwoColumnBlock(rows, header, nextHeaderAfter(header)).forEach((item) => {
      records.push(makeEsgRecord(context, {
        sourceSheet: sheetName,
        sourceRow: item.rowIndex + 1,
        metricCategory: 'Environmental',
        metricName: 'Waste Recycling',
        year: item.year,
        period: item.period,
        value: item.value,
        unit: '%',
        targetValue: target,
        targetDirection: 'max'
      }));
    });
    mappings.push({ sourceHeader: text(rows[header]?.[1]), targetField: 'Waste Recycling', confidence: 1 });
  }

  if (noiseHeaders.length) {
    const header = noiseHeaders[0];
    for (let index = header + 1; index < nextHeaderAfter(header); index += 1) {
      const parsed = parseYearAndPeriod(rows[index]?.[0]);
      if (!parsed.year) continue;
      const day = parseNumber(rows[index]?.[1]);
      const dayStandard = parseNumber(rows[index]?.[2]);
      const night = parseNumber(rows[index]?.[3]);
      const nightStandard = parseNumber(rows[index]?.[4]);

      if (day !== null) {
        records.push(makeEsgRecord(context, {
          sourceSheet: sheetName,
          sourceRow: index + 1,
          metricCategory: 'Environmental',
          metricName: 'Noise Level - Day',
          year: parsed.year,
          period: parsed.period,
          value: day,
          unit: 'dB',
          targetValue: dayStandard,
          standardValue: dayStandard,
          targetDirection: 'min',
          location: text(rows[header]?.[0]) || 'Loc.: A'
        }));
      }

      if (night !== null) {
        records.push(makeEsgRecord(context, {
          sourceSheet: sheetName,
          sourceRow: index + 1,
          metricCategory: 'Environmental',
          metricName: 'Noise Level - Night',
          year: parsed.year,
          period: parsed.period,
          value: night,
          unit: 'dB',
          targetValue: nightStandard,
          standardValue: nightStandard,
          targetDirection: 'min',
          location: text(rows[header]?.[0]) || 'Loc.: A'
        }));
      }
    }
    mappings.push({ sourceHeader: 'Day Time / Night Time / Standard', targetField: 'Noise metrics', confidence: 1 });
  }

  if (fatalityHeaders.length) {
    const header = fatalityHeaders[0];
    parseTwoColumnBlock(rows, header, nextHeaderAfter(header)).forEach((item) => {
      records.push(makeEsgRecord(context, {
        sourceSheet: sheetName,
        sourceRow: item.rowIndex + 1,
        metricCategory: 'Safety',
        metricName: 'Total Fatalities',
        year: item.year,
        period: item.period,
        value: item.value,
        unit: 'Count',
        targetValue: 0,
        targetDirection: 'min'
      }));
    });
    mappings.push({ sourceHeader: 'TF (Total fatalities)', targetField: 'Total Fatalities', confidence: 1 });
  }

  if (recordableHeaders.length) {
    const header = recordableHeaders[0];
    parseTwoColumnBlock(rows, header, nextHeaderAfter(header)).forEach((item) => {
      records.push(makeEsgRecord(context, {
        sourceSheet: sheetName,
        sourceRow: item.rowIndex + 1,
        metricCategory: 'Safety',
        metricName: 'Total Recordable Cases',
        year: item.year,
        period: item.period,
        value: item.value,
        unit: 'Count',
        targetValue: 0,
        targetDirection: 'min'
      }));
    });
    mappings.push({ sourceHeader: 'TS (Total Recordable cases)', targetField: 'Total Recordable Cases', confidence: 1 });
  }

  if (concernHeaders.length) {
    const header = concernHeaders[0];
    const concernRows = [];
    for (let index = header + 1; index < rows.length; index += 1) {
      const category = text(rows[index]?.[0]);
      const value = parseNumber(rows[index]?.[1]);
      if (!category || value === null) continue;
      concernRows.push({ category, value, rowIndex: index });
      records.push(makeEsgRecord(context, {
        sourceSheet: sheetName,
        sourceRow: index + 1,
        metricCategory: 'Social',
        metricName: category,
        concernCategory: category,
        year: new Date().getFullYear(),
        period: 'Up to Now',
        value,
        unit: 'No. of concerns',
        targetValue: null,
        targetDirection: 'min'
      }));
    }

    if (concernRows.length) {
      const aggregateValue = concernRows.reduce((sum, item) => sum + item.value, 0);
      records.push(makeEsgRecord(context, {
        sourceSheet: sheetName,
        sourceRow: header + 1,
        metricCategory: 'Social',
        metricName: 'Stakeholder Concerns',
        concernCategory: 'Stakeholder Concerns',
        year: new Date().getFullYear(),
        period: 'Up to Now',
        value: aggregateValue,
        unit: 'No. of concerns',
        targetValue: null,
        targetDirection: 'min',
        isAggregate: true
      }));
    }
    mappings.push({ sourceHeader: 'Category / No. of concerns', targetField: 'Stakeholder Concerns', confidence: 1 });
  }

  if (!records.length) errors.push('No known ESG metric blocks were detected.');
  if (records.length && mappings.length < 5) warnings.push('Only part of the expected ESG workbook structure was detected.');

  return {
    workbookProfile: 'LAUGFS ESG Metrics',
    mappings,
    records: { esgMetrics: records },
    reviewRecords: [],
    warnings,
    errors,
    diagnostics: {
      esgMetricRows: records.length,
      detectedMetricBlocks: mappings.length
    }
  };
}

function parseGenericFlatWorkbook(workbook, context, detectedType) {
  let schema = detectedType === 'training' ? TRAINING_SCHEMA : detectedType === 'accident' ? ACCIDENT_SCHEMA : FLAT_ESG_SCHEMA;
  let bestSheet = workbook.SheetNames[0];
  let best = { score: 0, rowIndex: -1, mappings: [] };

  workbook.SheetNames.forEach((sheetName) => {
    const candidate = findHeaderAndMapping(sheetRows(workbook, sheetName), schema);
    if (candidate.score > best.score) {
      best = candidate;
      bestSheet = sheetName;
    }
  });

  return {
    workbookProfile: 'Generic Flat Table',
    mappings: best.mappings,
    records: {},
    reviewRecords: [],
    warnings: [`A generic ${detectedType} layout was detected, but no safe source-specific parser matched it.`],
    errors: ['Import is blocked to prevent incorrect data mapping. Use the mapping report to update the source template or parser.'],
    diagnostics: { sheet: bestSheet, mappingScore: best.score }
  };
}

export async function analyseExcelFile(file) {
  if (!file) throw new Error('Select an Excel file.');
  if (!/\.(xlsx|xls|xlsm)$/i.test(file.name)) throw new Error('Only .xlsx, .xls and .xlsm files are supported.');

  const arrayBuffer = await file.arrayBuffer();
  const fileHash = await sha256(arrayBuffer);
  const workbook = XLSX.read(arrayBuffer, {
    type: 'array',
    cellDates: true,
    cellFormula: true,
    cellNF: true,
    cellText: true
  });

  const signature = workbookSignature(workbook);
  const profiles = loadProfiles();
  const remembered = profiles[signature] || null;
  const detection = detectWorkbook(workbook);
  const detectedType = remembered?.detectedType || detection.detectedType;

  const context = {
    fileName: file.name,
    fileSize: file.size,
    fileHash,
    signature
  };

  let parsed;
  if (detectedType === 'accident' && workbook.SheetNames.some((name) => normalize(name) === 'data')) {
    parsed = parseAccidentWorkbook(workbook, context);
  } else if (detectedType === 'training') {
    parsed = parseTrainingWorkbook(workbook, context);
  } else if (detectedType === 'esg') {
    parsed = parseEsgWorkbook(workbook, context);
  } else {
    parsed = parseGenericFlatWorkbook(workbook, context, detectedType);
  }

  const recordCounts = Object.fromEntries(
    Object.entries(parsed.records || {}).map(([table, records]) => [table, records.length])
  );
  const totalRecords = Object.values(recordCounts).reduce((sum, value) => sum + value, 0);
  const averageMappingConfidence = parsed.mappings?.length
    ? parsed.mappings.reduce((sum, item) => sum + Number(item.confidence || 0), 0) / parsed.mappings.length
    : 0;

  return {
    id: `analysis_${Date.now()}`,
    fileName: file.name,
    fileSize: file.size,
    fileHash,
    signature,
    sheetNames: workbook.SheetNames,
    detectedType,
    detectionConfidence: remembered ? 1 : detection.confidence,
    detectionCandidates: detection.candidates,
    profileUsed: Boolean(remembered),
    workbookProfile: parsed.workbookProfile,
    mappings: parsed.mappings || [],
    records: parsed.records || {},
    reviewRecords: parsed.reviewRecords || [],
    warnings: parsed.warnings || [],
    errors: parsed.errors || [],
    diagnostics: parsed.diagnostics || {},
    recordCounts,
    totalRecords,
    averageMappingConfidence,
    analysedAt: new Date().toISOString()
  };
}

export function formatBytes(bytes) {
  const value = Number(bytes || 0);
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(2)} MB`;
}

export function getImportableRecords(analysis, includeReviewRows = false) {
  const blockedKeys = new Set(
    (analysis?.reviewRecords || []).map((item) => item.record?.sourceImportKey).filter(Boolean)
  );

  return Object.fromEntries(
    Object.entries(analysis?.records || {}).map(([table, records]) => [
      table,
      includeReviewRows ? records : records.filter((record) => !blockedKeys.has(record.sourceImportKey))
    ])
  );
}
