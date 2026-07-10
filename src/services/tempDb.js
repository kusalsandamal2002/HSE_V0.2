import { excelSeedData, EXCEL_SEED_VERSION } from '../data/excelSeedData.js';
const DB_KEY = 'hse_v0_2_temp_database';

const initialDb = {
  accidents: [],
  trainings: [],
  esgMetrics: [],
  correctiveActions: [],
  nearMiss: [],
  workingHours: [],
  medicalExpenses: [],
  excelSourceSummary: null,
  excelSeedVersion: null,
  dataSchemaVersion: '0.3.2',
  auditLog: [],
  users: [],
  currentUser: null,
  rolePermissions: null, // Will be initialized by permissionService
  settings: {
    companyName: 'LAUGFS Corporation (Rubber) Limited',
    siteName: 'Miriswaththa, Millewa, Horana, Sri Lanka',
    version: '0.3.2',
    databaseMode: 'Temporary Browser Local DB',
    preparedBy: 'HSE Team',
    hseTargets: { year: new Date().getFullYear(), trir: '', ltifr: '', lostHours: '', observationClosure: '', trainingHours: '', openCapa: '', medicalCost: '' }
  }
};

function safeParse(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function standardRiskLevel(score) {
  const value = Number(score || 0);
  if (value >= 17) return 'Critical';
  if (value >= 10) return 'High';
  if (value >= 5) return 'Medium';
  if (value >= 1) return 'Low';
  return 'Not Rated';
}

function explicitLti(record) {
  const booleanValue = record?.isLti ?? record?.lostTimeCase ?? record?.lti;
  if (typeof booleanValue === 'boolean') return booleanValue;
  const direct = String(booleanValue ?? '').toLowerCase();
  if (['yes', 'true', '1', 'lti', 'lost time injury'].includes(direct)) return true;
  const classification = String(record?.lostTimeClassification ?? record?.caseClassification ?? '').toLowerCase();
  return classification.includes('lost time injury') || /\blti\b/.test(classification) || classification.includes('days away case');
}

function upgradeDbObject(source) {
  const next = {
    ...JSON.parse(JSON.stringify(initialDb)),
    ...(source || {}),
    settings: {
      ...initialDb.settings,
      ...((source || {}).settings || (source || {}).appSettings || {}),
      hseTargets: {
        ...initialDb.settings.hseTargets,
        ...(((source || {}).settings || {}).hseTargets || {})
      }
    }
  };
  let changed = next.dataSchemaVersion !== '0.3.2' || next.settings.version !== '0.3.2';
  next.accidents = (Array.isArray(next.accidents) ? next.accidents : []).map((record) => {
    const normalized = normalizeRecord('accidents', record);
    if (normalized.riskLevel !== record.riskLevel || normalized.isLti !== record.isLti) changed = true;
    return normalized;
  });
  next.correctiveActions = (Array.isArray(next.correctiveActions) ? next.correctiveActions : []).map((record) => normalizeRecord('correctiveActions', record));
  next.nearMiss = (Array.isArray(next.nearMiss) ? next.nearMiss : []).map((record) => normalizeRecord('nearMiss', record));
  next.trainings = (Array.isArray(next.trainings) ? next.trainings : []).map((record) => normalizeRecord('trainings', record));
  next.workingHours = (Array.isArray(next.workingHours) ? next.workingHours : []).map((record) => normalizeRecord('workingHours', record));
  next.medicalExpenses = (Array.isArray(next.medicalExpenses) ? next.medicalExpenses : []).map((record) => normalizeRecord('medicalExpenses', record));
  next.dataSchemaVersion = '0.3.2';
  next.settings.version = '0.3.2';
  next.auditLog = Array.isArray(next.auditLog) ? next.auditLog : [];
  return { next, changed };
}

export function loadDb() {
  const raw = localStorage.getItem(DB_KEY);
  if (!raw) {
    localStorage.setItem(DB_KEY, JSON.stringify(initialDb));
    return JSON.parse(JSON.stringify(initialDb));
  }
  const parsed = safeParse(raw);
  if (!parsed) return JSON.parse(JSON.stringify(initialDb));
  const { next, changed } = upgradeDbObject(parsed);
  if (changed) localStorage.setItem(DB_KEY, JSON.stringify(next));
  return next;
}

export function saveDb(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}


export function resetDb({ preserveUsers = true } = {}) {
  const existing = loadDb();
  const next = JSON.parse(JSON.stringify(initialDb));
  if (preserveUsers) {
    next.users = Array.isArray(existing.users) ? existing.users : [];
    next.rolePermissions = existing.rolePermissions || null;
    next.settings = { ...next.settings, ...(existing.settings || {}) };
  }
  localStorage.setItem(DB_KEY, JSON.stringify(next));
  return JSON.parse(JSON.stringify(next));
}


export function getRecords(tableName) {
  const db = loadDb();
  return Array.isArray(db[tableName]) ? db[tableName] : [];
}


function normalizeRecord(tableName, record) {
  const next = { ...(record || {}) };
  if (tableName === 'accidents') {
    const lost = Number(next.lostHours ?? next.lostTimeHours ?? next.lostTime ?? 0) || 0;
    const medical = Number(next.medicalExpense ?? next.medicalExpenseAmount ?? next.medicalExpenseLKR ?? next.medicalCost ?? 0) || 0;
    const calculatedScore = Number(next.riskScore || 0) || (Number(next.severity || 0) * Number(next.likelihood || 0));
    const calculatedLevel = standardRiskLevel(calculatedScore);
    next.lostHours = lost;
    next.lostTimeHours = lost;
    next.medicalExpense = medical;
    next.medicalExpenseAmount = medical;
    next.riskScore = calculatedScore;
    if (next.riskLevel && next.riskLevel !== calculatedLevel && !next.legacyRiskLevel) next.legacyRiskLevel = next.riskLevel;
    next.riskLevel = calculatedLevel;
    next.calculatedRiskLevel = calculatedLevel;
    next.isLti = explicitLti(next);
    if (!next.lostTimeClassification) next.lostTimeClassification = next.isLti ? 'Lost Time Injury (LTI)' : 'Not an LTI';
    if (next.accidentDate && !next.year) {
      const d = new Date(next.accidentDate);
      if (!Number.isNaN(d.getTime())) { next.year = d.getFullYear(); next.month = d.getMonth() + 1; }
    }
  }
  if (tableName === 'nearMiss') {
    const reported = Number(next.totalReported ?? 0) || 0;
    const completed = Number(next.completed ?? 0) || 0;
    const pending = Number(next.pending ?? 0) || 0;
    const unclassified = Math.max(0, Number(next.unclassified ?? next.statusUnassigned ?? (reported - completed - pending)) || 0);
    next.unclassified = unclassified;
    next.statusUnassigned = unclassified;
    next.reconciliationStatus = reported === completed + pending + unclassified ? 'Reconciled' : 'Check totals';
  }
  if (tableName === 'trainings') {
    const hours = Number(next.trainingHours ?? next.hours ?? 0) || 0;
    next.trainingHours = hours;
    next.hours = hours;
    next.durationStatus = hours > 0 ? 'Complete' : 'Missing';
  }
  if (tableName === 'correctiveActions') {
    const source = String(next.sourceModule || '').toLowerCase();
    const id = String(next.sourceRecordId || next.caseId || next.actionId || '').toLowerCase();
    const description = String(next.actionDescription || '').toLowerCase();
    const remarks = String(next.remarks || '').toLowerCase();
    next.actionClass = source.includes('near miss') && (id.startsWith('nm-') || id.startsWith('nma-')) && (description.includes('reported near miss') || remarks.includes('hse team'))
      ? 'Observation Summary'
      : 'Individual CAPA';
  }
  if (tableName === 'medicalExpenses') {
    const amount = Number(next.amountLkr ?? next.amountLKR ?? next.amount ?? next.medicalExpenseAmount ?? 0) || 0;
    next.amountLkr = amount;
    next.amount = amount;
  }
  if (tableName === 'workingHours') {
    const wh = Number(next.workingHours ?? next.totalWorkingHours ?? next.regularHours ?? 0) || 0;
    next.workingHours = wh;
    next.totalWorkingHours = wh;
  }
  return next;
}

function appendAudit(db, action, tableName, recordId, details = {}) {
  const entry = {
    id: `audit_${Date.now()}_${Math.random().toString(16).slice(2)}`,
    timestamp: new Date().toISOString(),
    action,
    tableName,
    recordId: recordId || '',
    user: db.currentUser?.username || 'system',
    details
  };
  db.auditLog = [entry, ...(Array.isArray(db.auditLog) ? db.auditLog : [])].slice(0, 5000);
}

export function saveRecord(tableName, record) {
  const db = loadDb();
  const current = Array.isArray(db[tableName]) ? [...db[tableName]] : [];
  const now = new Date().toISOString();
  const normalized = normalizeRecord(tableName, record);
  const preparedRecord = {
    ...normalized,
    id: record.id || `${tableName}_${Date.now()}_${Math.random().toString(16).slice(2)}`,
    createdAt: record.createdAt || now,
    updatedAt: now
  };

  const index = current.findIndex((item) => item.id === preparedRecord.id);
  if (index >= 0) current[index] = preparedRecord;
  else current.unshift(preparedRecord);

  db[tableName] = current;
  appendAudit(db, index >= 0 ? 'UPDATE' : 'CREATE', tableName, preparedRecord.id, { code: preparedRecord.caseId || preparedRecord.actionId || preparedRecord.trainingId || preparedRecord.nearMissId || preparedRecord.workingHourId || preparedRecord.expenseId || '' });
  saveDb(db);
  return preparedRecord;
}

export function deleteRecord(tableName, id) {
  const db = loadDb();
  db[tableName] = getRecords(tableName).filter((item) => item.id !== id);
  appendAudit(db, 'DELETE', tableName, id);
  saveDb(db);
}

export function clearTable(tableName) {
  const db = loadDb();
  db[tableName] = [];
  saveDb(db);
}

export function updateSettings(settings) {
  const db = loadDb();
  db.settings = { ...db.settings, ...settings, version: '0.3.2' };
  appendAudit(db, 'UPDATE_SETTINGS', 'settings', 'settings');
  saveDb(db);
  return db.settings;
}

export function exportTableJson(tableName) {
  const data = getRecords(tableName);
  downloadFile(`${tableName}_export_${todayString()}.json`, JSON.stringify(data, null, 2), 'application/json');
}

export function exportTableCsv(tableName) {
  const data = getRecords(tableName);
  downloadFile(`${tableName}_export_${todayString()}.csv`, toCsv(data), 'text/csv;charset=utf-8');
}

export function exportFullBackup() {
  const db = loadDb();
  downloadFile(`hse_v0_3_2_backup_${todayString()}.json`, JSON.stringify(db, null, 2), 'application/json');
}

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function toCsv(records) {
  if (!records.length) return '';
  const columns = Array.from(records.reduce((set, row) => {
    Object.keys(row).forEach((key) => set.add(key));
    return set;
  }, new Set()));

  const escape = (value) => {
    if (value === null || value === undefined) return '';
    const text = String(value).replaceAll('"', '""');
    return /[",\n]/.test(text) ? `"${text}"` : text;
  };

  return [columns.join(','), ...records.map((row) => columns.map((column) => escape(row[column])).join(','))].join('\n');
}

export function calculateRiskScore(severity, likelihood) {
  const score = Number(severity || 0) * Number(likelihood || 0);
  let level = 'Not Rated';
  if (score >= 17) level = 'Critical';
  else if (score >= 10) level = 'High';
  else if (score >= 5) level = 'Medium';
  else if (score >= 1) level = 'Low';
  return { score, level };
}

export function getActionPriority(level) {
  if (level === 'Critical') return 'Stop Work / Urgent';
  if (level === 'High') return 'Immediate Action';
  if (level === 'Medium') return 'Planned Correction';
  if (level === 'Low') return 'Monitor';
  return 'Not Rated';
}

export function countBy(records, field) {
  return records.reduce((acc, item) => {
    const key = item[field] || 'Unknown';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
}

export function sumBy(records, field) {
  return records.reduce((sum, item) => sum + Number(item[field] || 0), 0);
}

export function todayString() {
  return new Date().toISOString().slice(0, 10);
}

export function formatDate(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString();
}

export function nextCode(prefix, records, codeField) {
  const year = new Date().getFullYear();
  const countForYear = records.filter((record) => String(record[codeField] || '').includes(String(year))).length;
  return `${prefix}-${year}-${String(countForYear + 1).padStart(4, '0')}`;
}


function mergeSeedRecords(existing, incoming, keyField) {
  const safeExisting = Array.isArray(existing) ? existing : [];
  const safeIncoming = Array.isArray(incoming) ? incoming : [];
  const byKey = new Map();

  safeExisting.forEach((item) => {
    const key = item?.[keyField] || item?.id;
    if (key) byKey.set(String(key), item);
  });

  safeIncoming.forEach((item) => {
    const key = item?.[keyField] || item?.id;
    if (key) byKey.set(String(key), item);
  });

  return Array.from(byKey.values());
}

export function seedExcelDataIntoDb(options = {}) {
  const force = Boolean(options.force);
  const db = loadDb();

  if (!force && db.excelSeedVersion === EXCEL_SEED_VERSION) {
    return db;
  }

  db.accidents = mergeSeedRecords(db.accidents, excelSeedData.accidents, 'caseId');
  db.trainings = mergeSeedRecords(db.trainings, excelSeedData.trainings, 'trainingId');
  db.esgMetrics = mergeSeedRecords(db.esgMetrics, excelSeedData.esgMetrics, 'metricId');
  db.correctiveActions = mergeSeedRecords(db.correctiveActions, excelSeedData.correctiveActions, 'actionId');
  db.nearMiss = mergeSeedRecords(db.nearMiss, excelSeedData.nearMiss, 'nearMissId');
  db.workingHours = mergeSeedRecords(db.workingHours, excelSeedData.workingHours, 'workingHourId');
  db.medicalExpenses = mergeSeedRecords(db.medicalExpenses, excelSeedData.medicalExpenses, 'expenseId');
  db.excelSourceSummary = excelSeedData.excelSourceSummary;
  db.excelSeedVersion = EXCEL_SEED_VERSION;

  saveDb(db);
  return db;
}


export function importFullBackupObject(backupObject) {
  if (!backupObject || typeof backupObject !== 'object') throw new Error('Invalid backup file.');
  const current = loadDb();
  const next = {
    ...JSON.parse(JSON.stringify(initialDb)),
    ...backupObject,
    users: Array.isArray(backupObject.users) && backupObject.users.length ? backupObject.users : current.users,
    rolePermissions: backupObject.rolePermissions || current.rolePermissions,
    settings: { ...initialDb.settings, ...(backupObject.settings || {}) }
  };
  saveDb(next);
  return next;
}

export function getDbSummary() {
  const db = loadDb();
  return {
    accidents: (db.accidents || []).length,
    trainings: (db.trainings || []).length,
    esgMetrics: (db.esgMetrics || []).length,
    correctiveActions: (db.correctiveActions || []).length,
    nearMiss: (db.nearMiss || []).length,
    workingHours: (db.workingHours || []).length,
    medicalExpenses: (db.medicalExpenses || []).length
  };
}

/* HSE V0.3.3 SMART EXCEL IMPORT DB EXTENSION START */

function excelNaturalKey(tableName, record, options = {}) {
  const clean = (value) => String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!options.ignoreSource && record?.sourceImportKey) return clean(record.sourceImportKey);

  if (tableName === 'accidents') {
    return [
      clean(record.accidentDate || record.incidentDate || record.date),
      clean(record.employeeNo || record.empNo || record.employeeName),
      clean(record.accidentDescription || record.incidentDescription || record.accidents)
    ].join('|');
  }

  if (tableName === 'trainings') {
    return [
      clean(record.trainingDate || record.date),
      clean(record.trainingTopic || record.training)
    ].join('|');
  }

  if (tableName === 'esgMetrics') {
    return [
      clean(record.metricName),
      clean(record.year),
      clean(record.period || record.month),
      clean(record.location),
      clean(record.concernCategory)
    ].join('|');
  }

  if (tableName === 'correctiveActions') {
    return [
      clean(record.sourceRecordId || record.caseId),
      clean(record.actionDescription)
    ].join('|');
  }

  if (tableName === 'medicalExpenses') {
    return [
      clean(record.year),
      clean(record.month || record.period),
      clean(record.department),
      clean(record.expenseScope)
    ].join('|');
  }

  return clean(record.id || record.actionId || record.metricId || record.trainingId || record.caseId || record.expenseId);
}

function mergeImportedRecord(existing, incoming) {
  const protectedIdentity = {
    id: existing.id,
    createdAt: existing.createdAt
  };
  const next = { ...existing };

  Object.entries(incoming || {}).forEach(([key, value]) => {
    const sourceMetadata = key.startsWith('source') || key.startsWith('import');
    const isMeaningful = value !== undefined && value !== null && value !== '';

    if (sourceMetadata || isMeaningful) next[key] = value;
  });

  return {
    ...next,
    ...protectedIdentity,
    updatedAt: new Date().toISOString()
  };
}

export function getExcelImportHistory() {
  const db = loadDb();
  return Array.isArray(db.excelImportHistory) ? db.excelImportHistory : [];
}

export function commitSmartExcelImport(analysis, options = {}) {
  if (!analysis || typeof analysis !== 'object') throw new Error('Invalid Excel analysis.');
  if (Array.isArray(analysis.errors) && analysis.errors.length) {
    throw new Error('The analysed workbook contains blocking errors.');
  }

  const db = loadDb();
  db.excelImportHistory = Array.isArray(db.excelImportHistory) ? db.excelImportHistory : [];

  const duplicate = db.excelImportHistory.find(
    (item) => item.fileHash === analysis.fileHash && item.status === 'Completed'
  );
  if (duplicate && !options.force) {
    throw new Error(`This exact file was already imported on ${new Date(duplicate.importedAt).toLocaleString()}.`);
  }

  const allowedTables = [
    'accidents',
    'trainings',
    'esgMetrics',
    'correctiveActions',
    'nearMiss',
    'workingHours',
    'medicalExpenses'
  ];

  const incomingByTable = options.records || analysis.records || {};
  const rollback = {};
  const summaryByTable = {};
  let added = 0;
  let updated = 0;
  let skipped = 0;

  allowedTables.forEach((tableName) => {
    const incoming = Array.isArray(incomingByTable[tableName]) ? incomingByTable[tableName] : [];
    if (!incoming.length) return;

    const current = Array.isArray(db[tableName]) ? [...db[tableName]] : [];
    const before = [];
    const insertedIds = [];
    let tableAdded = 0;
    let tableUpdated = 0;
    let tableSkipped = 0;

    incoming.forEach((rawRecord) => {
      const incomingRecord = normalizeRecord(tableName, rawRecord);
      const sourceKeyValue = String(incomingRecord.sourceImportKey || '').trim().toLowerCase();
      const naturalKeyValue = excelNaturalKey(tableName, incomingRecord, { ignoreSource: true });
      const index = current.findIndex((record) => {
        const existingSourceKey = String(record.sourceImportKey || '').trim().toLowerCase();
        const existingNaturalKey = excelNaturalKey(tableName, record, { ignoreSource: true });
        return (sourceKeyValue && existingSourceKey === sourceKeyValue)
          || (naturalKeyValue && existingNaturalKey === naturalKeyValue);
      });

      if (index >= 0) {
        const merged = normalizeRecord(tableName, mergeImportedRecord(current[index], incomingRecord));
        const beforeJson = JSON.stringify(current[index]);
        const afterJson = JSON.stringify(merged);

        if (beforeJson === afterJson) {
          skipped += 1;
          tableSkipped += 1;
          return;
        }

        before.push(JSON.parse(beforeJson));
        current[index] = merged;
        updated += 1;
        tableUpdated += 1;
      } else {
        const now = new Date().toISOString();
        const prepared = normalizeRecord(tableName, {
          ...incomingRecord,
          id: incomingRecord.id || `${tableName}_excel_${Date.now()}_${Math.random().toString(16).slice(2)}`,
          createdAt: incomingRecord.createdAt || now,
          updatedAt: now
        });

        current.unshift(prepared);
        insertedIds.push(prepared.id);
        added += 1;
        tableAdded += 1;
      }
    });

    db[tableName] = current;
    rollback[tableName] = { before, insertedIds };
    summaryByTable[tableName] = {
      detected: incoming.length,
      added: tableAdded,
      updated: tableUpdated,
      skipped: tableSkipped
    };
  });

  const importId = `excel_import_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  const historyEntry = {
    id: importId,
    status: 'Completed',
    importedAt: new Date().toISOString(),
    fileName: analysis.fileName,
    fileHash: analysis.fileHash,
    fileSize: analysis.fileSize,
    detectedType: analysis.detectedType,
    detectionConfidence: analysis.detectionConfidence,
    workbookProfile: analysis.workbookProfile,
    signature: analysis.signature,
    sheetNames: analysis.sheetNames,
    mappings: analysis.mappings,
    diagnostics: analysis.diagnostics,
    warnings: analysis.warnings,
    reviewRowsExcluded: !options.includeReviewRows,
    summaryByTable,
    added,
    updated,
    skipped,
    rollback
  };

  db.excelImportHistory = [historyEntry, ...db.excelImportHistory].slice(0, 50);
  appendAudit(db, 'EXCEL_IMPORT', 'multiple', importId, {
    fileName: analysis.fileName,
    fileHash: analysis.fileHash,
    detectedType: analysis.detectedType,
    added,
    updated,
    skipped
  });

  saveDb(db);
  return { id: importId, added, updated, skipped, summaryByTable };
}

export function rollbackSmartExcelImport(importId) {
  const db = loadDb();
  const history = Array.isArray(db.excelImportHistory) ? db.excelImportHistory : [];
  const entry = history.find((item) => item.id === importId);
  if (!entry) throw new Error('Import history entry was not found.');
  if (entry.status === 'Rolled Back') throw new Error('This import was already rolled back.');

  let restored = 0;
  let removed = 0;

  Object.entries(entry.rollback || {}).forEach(([tableName, rollback]) => {
    let current = Array.isArray(db[tableName]) ? [...db[tableName]] : [];
    const inserted = new Set(rollback.insertedIds || []);

    const beforeRemove = current.length;
    current = current.filter((record) => !inserted.has(record.id));
    removed += beforeRemove - current.length;

    (rollback.before || []).forEach((record) => {
      const index = current.findIndex((item) => item.id === record.id);
      if (index >= 0) current[index] = record;
      else current.unshift(record);
      restored += 1;
    });

    db[tableName] = current;
  });

  entry.status = 'Rolled Back';
  entry.rolledBackAt = new Date().toISOString();
  appendAudit(db, 'EXCEL_IMPORT_ROLLBACK', 'multiple', importId, {
    fileName: entry.fileName,
    restored,
    removed
  });

  saveDb(db);
  return { restored, removed };
}

/* HSE V0.3.3 SMART EXCEL IMPORT DB EXTENSION END */
