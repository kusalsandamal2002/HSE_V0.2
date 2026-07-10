import { useMemo, useState } from 'react';
import { getRecords, loadDb, saveDb, saveRecord, updateSettings } from '../services/tempDb.js';

const DEFAULT_TARGETS = {
  year: new Date().getFullYear(),
  trir: '',
  ltifr: '',
  lostHours: '',
  observationClosure: '',
  trainingHours: '',
  openCapa: '',
  medicalCost: '',
};

const number = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const isClosed = (row) => {
  const value = `${row.status || ''} ${row.caStatus || ''} ${row.verificationStatus || ''}`.toLowerCase();
  return value.includes('closed') || value.includes('completed') || value.includes('verified');
};

const isObservationSummaryAction = (row) => {
  const source = String(row.sourceModule || '').toLowerCase();
  const id = String(row.sourceRecordId || row.caseId || row.actionId || '').toLowerCase();
  return source.includes('near miss') && (id.startsWith('nm-') || id.startsWith('nma-'));
};

const standardRiskLevel = (score) => {
  const value = number(score);
  if (value >= 17) return 'Critical';
  if (value >= 10) return 'High';
  if (value >= 5) return 'Medium';
  if (value >= 1) return 'Low';
  return 'Not Rated';
};

function Field({ label, children, note }) {
  return <label className="field"><span>{label}</span>{children}{note && <small style={{ color: '#64748b' }}>{note}</small>}</label>;
}

export default function DataCompletionCenter({ onChanged, onNavigate }) {
  const db = loadDb();
  const initialTargets = { ...DEFAULT_TARGETS, ...(db.settings?.hseTargets || {}) };
  const [targets, setTargets] = useState(initialTargets);
  const [slaDays, setSlaDays] = useState(db.settings?.legacyCapaSlaDays || '');
  const [message, setMessage] = useState('');
  const [capaRows, setCapaRows] = useState(() => getRecords('correctiveActions').filter((row) => !isObservationSummaryAction(row)));
  const [observationRows, setObservationRows] = useState(() => getRecords('nearMiss'));
  const [exposureRows, setExposureRows] = useState(() => getRecords('workingHours'));
  const [trainingRows, setTrainingRows] = useState(() => getRecords('trainings'));

  const openCapa = useMemo(() => capaRows.filter((row) => !isClosed(row)), [capaRows]);
  const missingTargetDates = useMemo(() => openCapa.filter((row) => !row.targetDate && !row.dueDate), [openCapa]);
  const missingTrainingHours = useMemo(() => trainingRows.filter((row) => number(row.trainingHours ?? row.hours) <= 0), [trainingRows]);
  const missingExposureContext = useMemo(() => exposureRows.filter((row) => number(row.employeeCount) <= 0 || number(row.daysWorked) <= 0), [exposureRows]);

  const observationSummary = useMemo(() => observationRows.reduce((acc, row) => {
    const reported = number(row.totalReported) || 1;
    const completed = number(row.completed);
    const pending = number(row.pending);
    const unclassified = Math.max(0, number(row.unclassified ?? row.statusUnassigned ?? (reported - completed - pending)));
    acc.reported += reported;
    acc.completed += completed;
    acc.pending += pending;
    acc.unclassified += unclassified;
    return acc;
  }, { reported: 0, completed: 0, pending: 0, unclassified: 0 }), [observationRows]);

  const medicalByDepartment = useMemo(() => {
    const map = new Map();
    getRecords('accidents').forEach((row) => {
      const department = row.department || 'Unassigned';
      const amount = number(row.medicalExpense ?? row.medicalExpenseAmount ?? row.medicalExpenseLKR ?? row.medicalExpenseLkr);
      map.set(department, (map.get(department) || 0) + amount);
    });
    return [...map.entries()].map(([department, amount]) => ({ department, amount })).filter((row) => row.amount > 0).sort((a, b) => b.amount - a.amount);
  }, []);

  const totalCaseMedical = medicalByDepartment.reduce((sum, row) => sum + row.amount, 0);

  const setCapaValue = (id, field, value) => setCapaRows((rows) => rows.map((row) => row.id === id ? { ...row, [field]: value } : row));
  const setObservationValue = (id, field, value) => setObservationRows((rows) => rows.map((row) => row.id === id ? { ...row, [field]: value } : row));
  const setExposureValue = (id, field, value) => setExposureRows((rows) => rows.map((row) => row.id === id ? { ...row, [field]: value } : row));
  const setTrainingValue = (id, value) => setTrainingRows((rows) => rows.map((row) => row.id === id ? { ...row, trainingHours: value, hours: value } : row));

  const saveTargets = () => {
    updateSettings({ ...loadDb().settings, version: '0.3.2', legacyCapaSlaDays: slaDays, hseTargets: targets });
    setMessage('Management targets and completion policy saved.');
    onChanged?.();
  };

  const saveCapa = () => {
    capaRows.forEach((row) => saveRecord('correctiveActions', row));
    setMessage('Incident CAPA updates saved.');
    onChanged?.();
  };

  const applySla = () => {
    const days = Number(slaDays);
    if (!Number.isFinite(days) || days <= 0) {
      setMessage('Enter an approved positive CAPA SLA in days first.');
      return;
    }
    if (!confirm(`Apply ${days}-day SLA to open legacy incident CAPA records that have no target date?`)) return;
    setCapaRows((rows) => rows.map((row) => {
      if (isClosed(row) || row.targetDate || row.dueDate) return row;
      const sourceDate = row.incidentDate || row.createdAt || new Date().toISOString();
      const target = new Date(sourceDate);
      if (Number.isNaN(target.getTime())) return row;
      target.setDate(target.getDate() + days);
      return { ...row, targetDate: target.toISOString().slice(0, 10), targetDateSource: `Approved legacy SLA (${days} days)` };
    }));
    setMessage('Target dates prepared. Review the dates and click Save CAPA Updates.');
  };

  const saveObservations = () => {
    observationRows.forEach((row) => {
      const reported = number(row.totalReported) || 1;
      const completed = number(row.completed);
      const pending = number(row.pending);
      const unclassified = Math.max(0, number(row.unclassified ?? (reported - completed - pending)));
      saveRecord('nearMiss', { ...row, completed, pending, unclassified, statusUnassigned: unclassified });
    });
    setMessage('Observation reconciliation saved.');
    onChanged?.();
  };

  const saveExposure = () => {
    exposureRows.forEach((row) => saveRecord('workingHours', row));
    setMessage('Exposure context saved.');
    onChanged?.();
  };

  const saveTraining = () => {
    trainingRows.forEach((row) => saveRecord('trainings', row));
    setMessage('Training duration corrections saved.');
    onChanged?.();
  };

  const applyMedicalAllocation = () => {
    if (!medicalByDepartment.length) {
      setMessage('No case-linked medical cost is available for allocation.');
      return;
    }
    if (!confirm('Replace department-total medical allocation rows with the reconciled accident case-level allocation?')) return;
    const existing = getRecords('medicalExpenses').filter((row) => !String(row.type || '').toLowerCase().includes('department'));
    const nextDepartmentRows = medicalByDepartment.map((row, index) => ({
      id: `auto_med_dept_${String(index + 1).padStart(2, '0')}`,
      expenseId: `ME-AUTO-D${String(index + 1).padStart(2, '0')}`,
      year: Number(targets.year) || new Date().getFullYear(),
      department: row.department,
      amountLkr: Number(row.amount.toFixed(2)),
      amount: Number(row.amount.toFixed(2)),
      medicalExpenseAmount: Number(row.amount.toFixed(2)),
      type: 'Department Total - Case Reconciled',
      allocationSource: 'Accident case medical expenses',
      remarks: 'Auto-reconciled from accident case-level medical expense values.',
    }));
    const currentDb = loadDb();
    currentDb.medicalExpenses = [...existing, ...nextDepartmentRows];
    saveDb(currentDb);
    setMessage(`Medical cost allocation completed: LKR ${Math.round(totalCaseMedical).toLocaleString()} allocated by department.`);
    onChanged?.();
  };

  const normalizeRisk = () => {
    const rows = getRecords('accidents');
    rows.forEach((row) => {
      const score = number(row.riskScore) || number(row.severity) * number(row.likelihood);
      const level = standardRiskLevel(score);
      saveRecord('accidents', { ...row, legacyRiskLevel: row.legacyRiskLevel || row.riskLevel || '', riskScore: score, riskLevel: level });
    });
    setMessage('Risk levels normalized to the standard 5×5 matrix.');
    onChanged?.();
  };

  const readiness = [
    { label: 'Management targets', ok: Object.entries(targets).filter(([key]) => key !== 'year').some(([, value]) => value !== '' && value != null), detail: 'Approved target values' },
    { label: 'Open CAPA target dates', ok: missingTargetDates.length === 0, detail: `${missingTargetDates.length} missing` },
    { label: 'Observation reconciliation', ok: observationSummary.unclassified === 0, detail: `${observationSummary.unclassified} unclassified` },
    { label: 'Exposure context', ok: missingExposureContext.length === 0, detail: `${missingExposureContext.length} rows incomplete` },
    { label: 'Training durations', ok: missingTrainingHours.length === 0, detail: `${missingTrainingHours.length} missing` },
    { label: 'Medical department allocation', ok: totalCaseMedical > 0, detail: `LKR ${Math.round(totalCaseMedical).toLocaleString()} case-linked` },
  ];
  const readinessScore = Math.round(readiness.filter((item) => item.ok).length / readiness.length * 100);

  return <section className="page-shell">
    <div className="page-title-row">
      <div><p className="eyebrow">Admin / Data Governance</p><h1>HSE Data Completion Center</h1><p>Complete the official values required for a fully decision-ready management dashboard. The app never invents approved targets, due dates or exposure data.</p></div>
      <div className="title-actions"><button className="secondary-btn" onClick={() => onNavigate?.('display-hse')}>Open HSE Display</button><button className="primary-btn" onClick={saveTargets}>Save Targets</button></div>
    </div>
    {message && <div className={message.toLowerCase().includes('enter') || message.toLowerCase().includes('no ') ? 'error-state' : 'success-message'}>{message}</div>}

    <div className="kpi-grid three">
      <div className="kpi-card"><span>Decision Data Readiness</span><strong>{readinessScore}%</strong><small>Based on required official inputs</small></div>
      <div className="kpi-card"><span>Open Incident CAPA</span><strong>{openCapa.length}</strong><small>{missingTargetDates.length} target dates missing</small></div>
      <div className="kpi-card"><span>Observation Reconciliation</span><strong>{observationSummary.reported}</strong><small>{observationSummary.completed} complete · {observationSummary.pending} pending · {observationSummary.unclassified} unclassified</small></div>
    </div>

    <div className="settings-grid">
      <div className="form-section">
        <div className="section-heading"><h3>1. Approved Annual HSE Targets</h3><p>Enter only values formally approved by factory management.</p></div>
        <div className="form-grid">
          <Field label="Target Year"><input type="number" value={targets.year ?? ''} onChange={(e) => setTargets((current) => ({ ...current, year: e.target.value }))} /></Field>
          <Field label="TRIR Maximum / 1M Hours"><input type="number" min="0" step="0.01" value={targets.trir ?? ''} onChange={(e) => setTargets((current) => ({ ...current, trir: e.target.value }))} /></Field>
          <Field label="LTIFR Maximum / 1M Hours"><input type="number" min="0" step="0.01" value={targets.ltifr ?? ''} onChange={(e) => setTargets((current) => ({ ...current, ltifr: e.target.value }))} /></Field>
          <Field label="Lost Hours Maximum"><input type="number" min="0" step="0.25" value={targets.lostHours ?? ''} onChange={(e) => setTargets((current) => ({ ...current, lostHours: e.target.value }))} /></Field>
          <Field label="Observation Closure Minimum %"><input type="number" min="0" max="100" step="0.1" value={targets.observationClosure ?? ''} onChange={(e) => setTargets((current) => ({ ...current, observationClosure: e.target.value }))} /></Field>
          <Field label="Training Hours Minimum"><input type="number" min="0" step="0.25" value={targets.trainingHours ?? ''} onChange={(e) => setTargets((current) => ({ ...current, trainingHours: e.target.value }))} /></Field>
          <Field label="Open Incident CAPA Maximum"><input type="number" min="0" step="1" value={targets.openCapa ?? ''} onChange={(e) => setTargets((current) => ({ ...current, openCapa: e.target.value }))} /></Field>
          <Field label="Medical Cost Maximum LKR"><input type="number" min="0" step="1" value={targets.medicalCost ?? ''} onChange={(e) => setTargets((current) => ({ ...current, medicalCost: e.target.value }))} /></Field>
        </div>
      </div>

      <div className="form-section">
        <div className="section-heading"><h3>2. Open Incident CAPA Governance</h3><p>Target date, owner and verification are required before overdue and on-time closure metrics are valid.</p></div>
        <div className="form-grid">
          <Field label="Approved Legacy CAPA SLA (days)" note="Optional bulk tool. It does not run until you confirm."><input type="number" min="1" value={slaDays} onChange={(e) => setSlaDays(e.target.value)} /></Field>
          <div className="field" style={{ alignSelf: 'end' }}><button className="secondary-btn" type="button" onClick={applySla}>Prepare Missing Target Dates</button></div>
        </div>
        <div style={{ overflowX: 'auto' }}><table className="records-table"><thead><tr><th>Action</th><th>Department</th><th>Owner</th><th>Target Date</th><th>Status</th><th>Verification</th></tr></thead><tbody>{openCapa.map((row) => <tr key={row.id}><td>{row.actionId || row.caseId}<br /><small>{row.actionDescription}</small></td><td>{row.department || '-'}</td><td><input value={row.actionOwner || ''} onChange={(e) => setCapaValue(row.id, 'actionOwner', e.target.value)} /></td><td><input type="date" value={row.targetDate || ''} onChange={(e) => setCapaValue(row.id, 'targetDate', e.target.value)} /></td><td><select value={row.status || row.caStatus || 'Open'} onChange={(e) => { setCapaValue(row.id, 'status', e.target.value); setCapaValue(row.id, 'caStatus', e.target.value); }}><option>Open</option><option>In Progress</option><option>Closed</option></select></td><td><select value={row.verificationStatus || 'Pending'} onChange={(e) => setCapaValue(row.id, 'verificationStatus', e.target.value)}><option>Pending</option><option>Verified</option><option>Rejected</option></select></td></tr>)}</tbody></table></div>
        <div className="settings-actions"><button className="primary-btn" onClick={saveCapa}>Save CAPA Updates</button></div>
      </div>

      <div className="form-section">
        <div className="section-heading"><h3>3. Observation Status Reconciliation</h3><p>Reported must equal completed + pending + unclassified. Replace unclassified values only when the source register confirms the status.</p></div>
        <div style={{ overflowX: 'auto' }}><table className="records-table"><thead><tr><th>Month</th><th>Reported</th><th>Completed</th><th>Pending</th><th>Unclassified</th><th>Check</th></tr></thead><tbody>{observationRows.map((row) => { const reported = number(row.totalReported) || 1; const completed = number(row.completed); const pending = number(row.pending); const unclassified = Math.max(0, number(row.unclassified ?? (reported - completed - pending))); const ok = completed + pending + unclassified === reported; return <tr key={row.id}><td>{row.monthName || row.month || row.date}</td><td>{reported}</td><td><input type="number" min="0" value={row.completed ?? 0} onChange={(e) => setObservationValue(row.id, 'completed', e.target.value)} /></td><td><input type="number" min="0" value={row.pending ?? 0} onChange={(e) => setObservationValue(row.id, 'pending', e.target.value)} /></td><td><input type="number" min="0" value={row.unclassified ?? unclassified} onChange={(e) => setObservationValue(row.id, 'unclassified', e.target.value)} /></td><td>{ok ? 'Reconciled' : 'Check totals'}</td></tr>; })}</tbody></table></div>
        <div className="settings-actions"><button className="primary-btn" onClick={saveObservations}>Save Observation Reconciliation</button></div>
      </div>

      <div className="form-section">
        <div className="section-heading"><h3>4. Exposure Context</h3><p>Complete employee count and days worked. Department-specific rate calculations also require department working-hour rows.</p></div>
        <div style={{ overflowX: 'auto' }}><table className="records-table"><thead><tr><th>Period</th><th>Department</th><th>Working Hours</th><th>Employee Count</th><th>Days Worked</th></tr></thead><tbody>{exposureRows.map((row) => <tr key={row.id}><td>{row.monthName || row.month}/{row.year}</td><td>{row.department || 'All Departments'}</td><td>{number(row.workingHours).toLocaleString()}</td><td><input type="number" min="0" value={row.employeeCount ?? ''} onChange={(e) => setExposureValue(row.id, 'employeeCount', e.target.value)} /></td><td><input type="number" min="0" value={row.daysWorked ?? ''} onChange={(e) => setExposureValue(row.id, 'daysWorked', e.target.value)} /></td></tr>)}</tbody></table></div>
        <div className="settings-actions"><button className="primary-btn" onClick={saveExposure}>Save Exposure Context</button><button className="secondary-btn" onClick={() => onNavigate?.('working-hours-entry')}>Add Department Working Hours</button></div>
      </div>

      <div className="form-section">
        <div className="section-heading"><h3>5. Training Duration Completion</h3><p>Only records with missing duration are listed.</p></div>
        {missingTrainingHours.length === 0 ? <p className="success-message">All training records have a duration.</p> : <div style={{ overflowX: 'auto' }}><table className="records-table"><thead><tr><th>Training</th><th>Date</th><th>Participants</th><th>Duration Hours</th></tr></thead><tbody>{missingTrainingHours.map((row) => <tr key={row.id}><td>{row.trainingTopic || row.training || row.trainingId}</td><td>{row.trainingDate || row.date}</td><td>{row.participantCount ?? row.participants ?? row.numberOfParticipants ?? 0}</td><td><input type="number" min="0" step="0.25" value={row.trainingHours ?? row.hours ?? ''} onChange={(e) => setTrainingValue(row.id, e.target.value)} /></td></tr>)}</tbody></table></div>}
        <div className="settings-actions"><button className="primary-btn" onClick={saveTraining}>Save Training Durations</button></div>
      </div>

      <div className="form-section">
        <div className="section-heading"><h3>6. Medical Cost Reconciliation</h3><p>Case-linked accident expenses currently reconcile to LKR {Math.round(totalCaseMedical).toLocaleString()}. This tool builds department totals from the case records.</p></div>
        <div style={{ overflowX: 'auto' }}><table className="records-table"><thead><tr><th>Department</th><th>Case-linked Medical Cost</th></tr></thead><tbody>{medicalByDepartment.map((row) => <tr key={row.department}><td>{row.department}</td><td>LKR {Math.round(row.amount).toLocaleString()}</td></tr>)}</tbody></table></div>
        <div className="settings-actions"><button className="primary-btn" onClick={applyMedicalAllocation}>Apply Reconciled Department Allocation</button><button className="secondary-btn" onClick={normalizeRisk}>Normalize Legacy Risk Levels</button></div>
      </div>

      <div className="form-section">
        <div className="section-heading"><h3>Completion Checklist</h3><p>All items must be green before the dashboard can show 100% decision-data readiness.</p></div>
        <div style={{ display: 'grid', gap: 8 }}>{readiness.map((item) => <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '10px 12px', border: '1px solid #dbe4ef', borderRadius: 10, background: item.ok ? '#ecfdf5' : '#fff7ed' }}><strong>{item.ok ? '✓' : '!' } {item.label}</strong><span>{item.detail}</span></div>)}</div>
      </div>
    </div>
  </section>;
}
