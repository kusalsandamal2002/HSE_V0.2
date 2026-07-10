import { useEffect, useMemo, useState } from 'react';
import { departments } from '../data/masterData.js';
import { Field, Section, StatusBadge, ValidationPanel } from '../components/ui.jsx';
import { getRecords, nextCode, saveRecord } from '../services/tempDb.js';

const blank = {
  id: '', nearMissId: '', date: '', source: 'Shop Floor', department: 'Production',
  category: 'Near Miss', description: '', riskLevel: 'Medium', actionRequired: '',
  responsiblePerson: '', targetDate: '', status: 'Open', closedDate: '', evidenceRef: '', remarks: ''
};

export default function NearMissEntry({ onSaved }) {
  const [form, setForm] = useState(blank);
  const [records, setRecords] = useState([]);
  const [errors, setErrors] = useState([]);
  const [message, setMessage] = useState('');
  useEffect(() => setRecords(getRecords('nearMiss') || []), []);
  const openCount = useMemo(() => records.filter((row) => !['completed', 'verified', 'closed'].includes(String(row.status || '').toLowerCase())).length, [records]);
  const setValue = (field, value) => { setForm((current) => ({ ...current, [field]: value })); setMessage(''); setErrors([]); };
  const validate = () => {
    const next = [];
    if (!form.date) next.push('Observation date is required.');
    if (!form.department) next.push('Department is required.');
    if (!form.description.trim()) next.push('Observation description is required.');
    if (['Open', 'In Progress', 'Overdue'].includes(form.status)) {
      if (!form.actionRequired.trim()) next.push('Action required is mandatory for an open observation.');
      if (!form.responsiblePerson.trim()) next.push('Responsible person is mandatory for an open observation.');
      if (!form.targetDate) next.push('Target date is mandatory for an open observation.');
    }
    if (['Completed', 'Verified'].includes(form.status) && !form.evidenceRef.trim()) next.push('Evidence reference is required for completed or verified observations.');
    setErrors(next);
    return next.length === 0;
  };
  const save = (event) => {
    event.preventDefault();
    if (!validate()) return;
    const date = new Date(form.date);
    const record = saveRecord('nearMiss', {
      ...form,
      nearMissId: form.nearMissId || nextCode('NM', records, 'nearMissId'),
      year: date.getFullYear(), month: date.getMonth() + 1,
      totalReported: 1,
      completed: ['Completed', 'Verified'].includes(form.status) ? 1 : 0,
      pending: ['Open', 'In Progress', 'Overdue'].includes(form.status) ? 1 : 0
    });
    setRecords(getRecords('nearMiss') || []);
    setForm(blank);
    setMessage(`Saved ${record.nearMissId}`);
    onSaved?.();
  };
  const load = (record) => { setForm({ ...blank, ...record }); setMessage(`${record.nearMissId} loaded for update.`); };
  return <section className="page-shell"><div className="page-title-row"><div><p className="eyebrow">Data Entry / Leading Indicators</p><h1>Near Miss / Unsafe Entry</h1><p>Capture individual observations with ownership, due dates, status and verification evidence.</p></div><button className="primary-btn" form="near-miss-form">{form.id ? 'Update Observation' : 'Save Observation'}</button></div>{message && <div className="success-message">{message}</div>}<ValidationPanel errors={errors} /><div className="entry-layout"><form id="near-miss-form" onSubmit={save} className="form-stack"><Section title="Observation Details"><Field label="Observation ID"><input value={form.nearMissId} placeholder="Auto: NM-2026-0001" onChange={(e) => setValue('nearMissId', e.target.value)} /></Field><Field label="Date" required><input type="date" value={form.date} onChange={(e) => setValue('date', e.target.value)} /></Field><Field label="Source"><select value={form.source} onChange={(e) => setValue('source', e.target.value)}><option>HSE Team</option><option>Shop Floor</option><option>Supervisor</option><option>Audit</option><option>Other</option></select></Field><Field label="Department" required><select value={form.department} onChange={(e) => setValue('department', e.target.value)}>{departments.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Category"><select value={form.category} onChange={(e) => setValue('category', e.target.value)}><option>Near Miss</option><option>Unsafe Act</option><option>Unsafe Condition</option><option>Safety Observation</option><option>High Potential Near Miss</option></select></Field><Field label="Risk Level"><select value={form.riskLevel} onChange={(e) => setValue('riskLevel', e.target.value)}><option>Low</option><option>Medium</option><option>High</option><option>Critical</option></select></Field><Field label="Description" span={2} required><textarea value={form.description} onChange={(e) => setValue('description', e.target.value)} placeholder="Describe what was observed" /></Field></Section><Section title="Action & Verification"><Field label="Responsible Person"><input value={form.responsiblePerson} onChange={(e) => setValue('responsiblePerson', e.target.value)} /></Field><Field label="Target Date"><input type="date" value={form.targetDate} onChange={(e) => setValue('targetDate', e.target.value)} /></Field><Field label="Status"><select value={form.status} onChange={(e) => setValue('status', e.target.value)}><option>Open</option><option>In Progress</option><option>Overdue</option><option>Completed</option><option>Verified</option></select></Field><Field label="Closed Date"><input type="date" value={form.closedDate} onChange={(e) => setValue('closedDate', e.target.value)} /></Field><Field label="Action Required" span={2}><textarea value={form.actionRequired} onChange={(e) => setValue('actionRequired', e.target.value)} /></Field><Field label="Evidence Reference" span={2}><input value={form.evidenceRef} onChange={(e) => setValue('evidenceRef', e.target.value)} placeholder="Photo / audit / work order / verification reference" /></Field><Field label="Remarks" span={2}><textarea value={form.remarks} onChange={(e) => setValue('remarks', e.target.value)} /></Field></Section></form><aside className="side-panel"><div className="mini-card emphasis"><span>Total Observations</span><strong>{records.reduce((sum, row) => sum + Number(row.totalReported || 1), 0)}</strong></div><div className="mini-card small"><span>Open Individual Records</span><strong>{openCount}</strong></div><div className="recent-card"><h3>Recent Observations</h3>{records.slice(0, 8).map((record) => <button className="recent-row clickable" key={record.id} onClick={() => load(record)}><b>{record.nearMissId}</b><span>{record.department}</span><StatusBadge value={record.status} /></button>)}</div></aside></div></section>;
}
