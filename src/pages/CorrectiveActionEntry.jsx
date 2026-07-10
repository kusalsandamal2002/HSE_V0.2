import { useEffect, useState } from 'react';
import { caStatuses, departments, verificationStatuses } from '../data/masterData.js';
import { exportTableCsv, exportTableJson, getRecords, nextCode, saveRecord } from '../services/tempDb.js';
import { Field, Section, StatusBadge, ValidationPanel } from '../components/ui.jsx';

const blankAction = {
  id: '',
  actionId: '',
  sourceModule: 'Accident',
  sourceRecordId: '',
  actionDescription: '',
  actionOwner: '',
  department: 'Production',
  targetDate: '',
  caStatus: 'Open',
  verificationStatus: 'Pending',
  closedDate: '',
  evidenceRef: '',
  remarks: ''
};

export default function CorrectiveActionEntry({ onSaved }) {
  const [form, setForm] = useState(blankAction);
  const [records, setRecords] = useState([]);
  const [errors, setErrors] = useState([]);
  const [message, setMessage] = useState('');

  useEffect(() => setRecords(getRecords('correctiveActions') || []), []);

  const openActions = records.filter(r => ['Open', 'In Progress', 'Overdue'].includes(r.caStatus)).length;

  const setValue = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors([]);
    setMessage('');
  };

  const validate = () => {
    const nextErrors = [];
    if (!form.actionDescription.trim()) nextErrors.push('Action description is required.');
    if (!form.actionOwner.trim()) nextErrors.push('Action owner is required.');
    if (!form.targetDate) nextErrors.push('Target date is required.');
    if (form.caStatus === 'Closed' && !form.closedDate) nextErrors.push('Closed date is required when status is Closed.');
    if ((form.caStatus === 'Closed' || form.verificationStatus === 'Verified') && !form.evidenceRef.trim()) nextErrors.push('Evidence reference is required for closed or verified actions.');
    setErrors(nextErrors);
    return nextErrors.length === 0;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate()) return;

    const prepared = {
      ...form,
      actionId: form.actionId || nextCode('CA', records, 'actionId'),
    };

    const saved = saveRecord('correctiveActions', prepared);
    const updated = getRecords('correctiveActions');
    setRecords(updated);
    setForm(blankAction);
    setMessage(`${saved.actionId} saved successfully.`);
    onSaved?.();
  };

  const loadRecord = (record) => {
    setForm({ ...blankAction, ...record });
    setMessage(`${record.actionId} loaded for update.`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const clearForm = () => {
    setForm(blankAction);
    setErrors([]);
    setMessage('Form cleared.');
  };

  return (
    <section className="page-shell">
      <div className="page-title-row">
        <div>
          <p className="eyebrow">Data Entry / Corrective Actions</p>
          <h1>Corrective Action Entry</h1>
          <p>Track standalone or linked corrective and preventive actions (CAPA).</p>
        </div>
        <div className="title-actions">
          <button className="secondary-btn" onClick={() => exportTableCsv('correctiveActions')}>Export CSV</button>
          <button className="secondary-btn" onClick={() => exportTableJson('correctiveActions')}>Export JSON</button>
          <button className="ghost-btn" onClick={clearForm}>Clear</button>
          <button className="primary-btn" form="ca-form">{form.id ? 'Update Action' : 'Save Action'}</button>
        </div>
      </div>

      {message && <div className="success-message">{message}</div>}
      <ValidationPanel errors={errors} />

      <div className="content-split compact">
        <form id="ca-form" className="entry-form" onSubmit={handleSubmit}>
          <Section title="1. Action Details">
            <Field label="Action ID">
              <input value={form.actionId} placeholder="Auto: CA-2026-0001" onChange={(e) => setValue('actionId', e.target.value)} />
            </Field>
            <Field label="Source Module">
              <select value={form.sourceModule} onChange={(e) => setValue('sourceModule', e.target.value)}>
                <option>Accident</option>
                <option>Near Miss</option>
                <option>Audit / Inspection</option>
                <option>Management Review</option>
                <option>Other</option>
              </select>
            </Field>
            <Field label="Source Record ID" span={2}>
              <input value={form.sourceRecordId} placeholder="E.g. ACC-2026-0001" onChange={(e) => setValue('sourceRecordId', e.target.value)} />
            </Field>
            <Field label="Action Description" span={2} required>
              <textarea value={form.actionDescription} placeholder="Detailed corrective or preventive action" onChange={(e) => setValue('actionDescription', e.target.value)} />
            </Field>
            <Field label="Action Owner" required>
              <input value={form.actionOwner} placeholder="Responsible person" onChange={(e) => setValue('actionOwner', e.target.value)} />
            </Field>
            <Field label="Department">
              <select value={form.department} onChange={(e) => setValue('department', e.target.value)}>
                {departments.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
          </Section>

          <Section title="2. Status & Tracking">
            <Field label="Target Date" required>
              <input type="date" value={form.targetDate} onChange={(e) => setValue('targetDate', e.target.value)} />
            </Field>
            <Field label="CA Status">
              <select value={form.caStatus} onChange={(e) => setValue('caStatus', e.target.value)}>
                {caStatuses.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Verification Status">
              <select value={form.verificationStatus} onChange={(e) => setValue('verificationStatus', e.target.value)}>
                {verificationStatuses.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Closed Date">
              <input type="date" value={form.closedDate} onChange={(e) => setValue('closedDate', e.target.value)} />
            </Field>
            <Field label="Evidence Reference" span={2}>
              <input value={form.evidenceRef} placeholder="Photo / report / work order / verification reference" onChange={(e) => setValue('evidenceRef', e.target.value)} />
            </Field>
            <Field label="Remarks" span={2}>
              <textarea value={form.remarks} placeholder="Verification notes or update logs" onChange={(e) => setValue('remarks', e.target.value)} />
            </Field>
          </Section>
        </form>

        <aside className="side-panel sticky-panel">
          <div className="mini-card emphasis risk-high">
            <span>Open Actions</span>
            <strong>{openActions}</strong>
            <p>Require attention</p>
          </div>
          <div className="mini-card small">
            <span>Total Actions</span>
            <strong>{records.length}</strong>
          </div>
          <div className="recent-card">
            <h3>Recent Actions</h3>
            {records.length === 0 ? <p className="empty-text">No records saved yet.</p> : records.slice(0, 8).map((record) => (
              <button className="recent-row clickable" key={record.id} onClick={() => loadRecord(record)}>
                <b>{record.actionId}</b>
                <span>{record.actionOwner}</span>
                <StatusBadge value={record.caStatus} />
              </button>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
}
