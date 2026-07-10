
import { useMemo, useRef, useState } from 'react';
import {
  analyseExcelFile,
  formatBytes,
  getImportableRecords,
  rememberMappingProfile
} from '../services/smartExcelImport.js';
import {
  commitSmartExcelImport,
  getExcelImportHistory,
  rollbackSmartExcelImport
} from '../services/tempDb.js';

const TABLE_LABELS = {
  accidents: 'Accidents',
  correctiveActions: 'Corrective Actions / CAPA',
  trainings: 'Training Records',
  esgMetrics: 'ESG Metrics',
  medicalExpenses: 'Medical Expenses',
  nearMiss: 'Near Miss',
  workingHours: 'Working Hours'
};

function ConfidenceBadge({ value }) {
  const percent = Math.round(Number(value || 0) * 100);
  const className = percent >= 90 ? 'smart-confidence high' : percent >= 75 ? 'smart-confidence medium' : 'smart-confidence low';
  return <span className={className}>{percent}%</span>;
}

function StatusCard({ label, value, note, tone = 'blue' }) {
  return (
    <div className={`smart-import-stat tone-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}

export default function SmartExcelImport({ onChanged }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [busy, setBusy] = useState(false);
  const [includeReviewRows, setIncludeReviewRows] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [selectedTable, setSelectedTable] = useState('');
  const [history, setHistory] = useState(() => getExcelImportHistory());

  const importable = useMemo(
    () => getImportableRecords(analysis, includeReviewRows),
    [analysis, includeReviewRows]
  );

  const importableCount = useMemo(
    () => Object.values(importable || {}).reduce((sum, records) => sum + records.length, 0),
    [importable]
  );

  const activeTable = selectedTable || Object.keys(analysis?.records || {})[0] || '';
  const previewRows = (analysis?.records?.[activeTable] || []).slice(0, 25);

  const analyse = async (file) => {
    if (!file) return;
    setBusy(true);
    setError('');
    setMessage('');
    setAnalysis(null);
    setSelectedTable('');

    try {
      const result = await analyseExcelFile(file);
      setAnalysis(result);
      setSelectedTable(Object.keys(result.records || {})[0] || '');
      if (result.errors.length) {
        setError('The file was analysed, but safe import is blocked until the listed errors are resolved.');
      } else {
        setMessage(`${result.workbookProfile} detected. Review the mapping and preview, then import.`);
      }
    } catch (exception) {
      setError(exception.message || 'Excel analysis failed.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleFiles = (files) => {
    const file = files?.[0];
    if (file) analyse(file);
  };

  const handleImport = () => {
    if (!analysis || analysis.errors.length) return;
    setBusy(true);
    setError('');
    setMessage('');

    try {
      const result = commitSmartExcelImport(analysis, {
        includeReviewRows,
        records: importable
      });
      rememberMappingProfile(analysis);
      setHistory(getExcelImportHistory());
      setMessage(
        `Import completed: ${result.added} added, ${result.updated} updated, ${result.skipped} unchanged.`
      );
      onChanged?.();
    } catch (exception) {
      setError(exception.message || 'Import failed.');
    } finally {
      setBusy(false);
    }
  };

  const rollbackLatest = () => {
    const latest = history[0];
    if (!latest) return;
    if (!window.confirm(`Rollback import "${latest.fileName}" from ${new Date(latest.importedAt).toLocaleString()}?`)) return;

    try {
      const result = rollbackSmartExcelImport(latest.id);
      setHistory(getExcelImportHistory());
      setMessage(`Rollback completed. ${result.restored} records restored and ${result.removed} imported records removed.`);
      setError('');
      onChanged?.();
    } catch (exception) {
      setError(exception.message || 'Rollback failed.');
    }
  };

  const exportAnalysis = () => {
    if (!analysis) return;
    const safe = {
      fileName: analysis.fileName,
      fileHash: analysis.fileHash,
      detectedType: analysis.detectedType,
      detectionConfidence: analysis.detectionConfidence,
      workbookProfile: analysis.workbookProfile,
      sheetNames: analysis.sheetNames,
      mappings: analysis.mappings,
      warnings: analysis.warnings,
      errors: analysis.errors,
      diagnostics: analysis.diagnostics,
      recordCounts: analysis.recordCounts
    };
    const blob = new Blob([JSON.stringify(safe, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `excel_mapping_report_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="page-shell smart-import-page">
      <div className="page-title-row">
        <div>
          <p className="eyebrow">Data Entry / Controlled Automation</p>
          <h1>Smart Excel Import</h1>
          <p>
            Offline adaptive mapping for Accident Summary, Training and ESG workbooks.
            Files are previewed, validated, de-duplicated and upserted without blindly overwriting manually completed fields.
          </p>
        </div>
        <div className="title-actions">
          <button className="secondary-btn" type="button" disabled={!analysis} onClick={exportAnalysis}>Export Mapping Report</button>
          <button className="ghost-btn" type="button" disabled={!history.length} onClick={rollbackLatest}>Rollback Latest Import</button>
        </div>
      </div>

      {message && <div className="success-message">{message}</div>}
      {error && <div className="validation-panel"><strong>{error}</strong></div>}

      <div
        className={`smart-import-dropzone ${dragging ? 'dragging' : ''}`}
        onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => { event.preventDefault(); setDragging(false); }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          handleFiles(event.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.xlsm"
          hidden
          onChange={(event) => handleFiles(event.target.files)}
        />
        <div className="smart-import-icon">XLSX</div>
        <div>
          <h3>{busy ? 'Analysing workbook…' : 'Drop an Excel file here'}</h3>
          <p>or click to select the latest Accident Summary, Training or ESG workbook</p>
        </div>
        <span className="smart-import-local">100% local processing</span>
      </div>

      {analysis && (
        <>
          <div className="smart-import-stats">
            <StatusCard label="Detected Profile" value={analysis.workbookProfile} note={analysis.detectedType.toUpperCase()} tone="blue" />
            <StatusCard label="Detection Confidence" value={`${Math.round(analysis.detectionConfidence * 100)}%`} note={analysis.profileUsed ? 'Remembered profile used' : 'Workbook structure analysis'} tone={analysis.detectionConfidence >= .9 ? 'green' : 'orange'} />
            <StatusCard label="Records Detected" value={analysis.totalRecords} note={`${analysis.reviewRecords.length} require review`} tone="purple" />
            <StatusCard label="Safe to Import" value={importableCount} note={includeReviewRows ? 'Includes review rows' : 'Review rows excluded'} tone={analysis.errors.length ? 'red' : 'green'} />
          </div>

          <div className="smart-import-layout">
            <div className="smart-import-main">
              <div className="smart-import-card">
                <div className="smart-import-card-head">
                  <div>
                    <h2>Workbook Verification</h2>
                    <p>{analysis.fileName} · {formatBytes(analysis.fileSize)}</p>
                  </div>
                  <ConfidenceBadge value={analysis.averageMappingConfidence || analysis.detectionConfidence} />
                </div>

                <div className="smart-import-facts">
                  <div><span>Workbook type</span><strong>{analysis.detectedType}</strong></div>
                  <div><span>Sheets</span><strong>{analysis.sheetNames.join(', ')}</strong></div>
                  <div><span>File fingerprint</span><strong>{analysis.fileHash.slice(0, 16)}…</strong></div>
                  <div><span>Import mode</span><strong>Safe Upsert</strong></div>
                </div>

                {!!analysis.warnings.length && (
                  <div className="smart-import-warning-list">
                    <h3>Warnings</h3>
                    {analysis.warnings.map((item) => <p key={item}>• {item}</p>)}
                  </div>
                )}

                {!!analysis.errors.length && (
                  <div className="smart-import-error-list">
                    <h3>Blocking errors</h3>
                    {analysis.errors.map((item) => <p key={item}>• {item}</p>)}
                  </div>
                )}
              </div>

              <div className="smart-import-card">
                <div className="smart-import-card-head">
                  <div>
                    <h2>Column / Metric Mapping</h2>
                    <p>Exact aliases are preferred. Similar headers use semantic confidence scoring.</p>
                  </div>
                </div>

                <div className="smart-import-table-wrap">
                  <table className="smart-import-table">
                    <thead>
                      <tr>
                        <th>Source</th>
                        <th>Application field / metric</th>
                        <th>Confidence</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analysis.mappings.map((mapping, index) => (
                        <tr key={`${mapping.sourceHeader}-${index}`}>
                          <td>{mapping.sourceHeader}</td>
                          <td>{mapping.targetField}</td>
                          <td><ConfidenceBadge value={mapping.confidence} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="smart-import-card">
                <div className="smart-import-card-head">
                  <div>
                    <h2>Import Preview</h2>
                    <p>Showing the first 25 normalized records. Raw source references are retained on every record.</p>
                  </div>
                </div>

                <div className="smart-import-tabs">
                  {Object.entries(analysis.recordCounts).map(([table, count]) => (
                    <button
                      key={table}
                      type="button"
                      className={activeTable === table ? 'active' : ''}
                      onClick={() => setSelectedTable(table)}
                    >
                      {TABLE_LABELS[table] || table} <b>{count}</b>
                    </button>
                  ))}
                </div>

                <div className="smart-import-table-wrap preview">
                  <table className="smart-import-table">
                    <thead>
                      <tr>
                        <th>Status</th>
                        <th>Source row</th>
                        <th>Primary identity</th>
                        <th>Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewRows.map((record) => (
                        <tr key={record.sourceImportKey}>
                          <td>
                            <span className={`smart-row-status ${record.importQualityStatus === 'Review Required' ? 'review' : 'verified'}`}>
                              {record.importQualityStatus || 'Verified'}
                            </span>
                          </td>
                          <td>{record.sourceSheet} #{record.sourceRow}</td>
                          <td>
                            {record.caseId || record.trainingId || record.metricId || record.actionId || record.expenseId}
                          </td>
                          <td>
                            {record.accidentDescription || record.trainingTopic || record.metricName || record.actionDescription || `${record.department || ''} ${record.amountLkr ?? ''}`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <aside className="smart-import-side">
              <div className="smart-import-card sticky-panel">
                <h2>Import Control</h2>

                <label className="smart-import-check">
                  <input
                    type="checkbox"
                    checked={includeReviewRows}
                    onChange={(event) => setIncludeReviewRows(event.target.checked)}
                  />
                  <span>
                    <strong>Include review-required rows</strong>
                    <small>Keep disabled for maximum data accuracy.</small>
                  </span>
                </label>

                <div className="smart-import-count-list">
                  {Object.entries(importable).map(([table, records]) => (
                    <div key={table}>
                      <span>{TABLE_LABELS[table] || table}</span>
                      <strong>{records.length}</strong>
                    </div>
                  ))}
                </div>

                <button
                  className="primary-btn smart-import-submit"
                  type="button"
                  disabled={busy || analysis.errors.length > 0 || importableCount === 0}
                  onClick={handleImport}
                >
                  {busy ? 'Processing…' : `Import ${importableCount} Verified Records`}
                </button>

                <p className="smart-import-safety">
                  Existing matching records are updated. New records are added. Blank Excel cells do not erase manually completed app fields.
                </p>
              </div>

              <div className="smart-import-card">
                <h2>Accuracy Controls</h2>
                <ul className="smart-import-controls">
                  <li>Workbook fingerprint detection</li>
                  <li>Exact template parsers</li>
                  <li>Semantic header confidence</li>
                  <li>Type and value validation</li>
                  <li>Duplicate-safe natural keys</li>
                  <li>Preview before commit</li>
                  <li>Import audit history</li>
                  <li>One-click rollback</li>
                  <li>Remembered approved mappings</li>
                </ul>
              </div>

              <div className="smart-import-card">
                <h2>Recent Imports</h2>
                <div className="smart-import-history">
                  {history.slice(0, 6).map((item) => (
                    <div key={item.id}>
                      <strong>{item.fileName}</strong>
                      <span>{new Date(item.importedAt).toLocaleString()}</span>
                      <small>{item.added} added · {item.updated} updated</small>
                    </div>
                  ))}
                  {!history.length && <p className="empty-text">No Excel imports yet.</p>}
                </div>
              </div>
            </aside>
          </div>
        </>
      )}
    </section>
  );
}
