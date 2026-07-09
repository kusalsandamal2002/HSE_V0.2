import { useEffect, useState } from 'react';
import { departments } from '../data/masterData.js';
import { Field, Section, StatusBadge } from '../components/ui.jsx';
import { getRecords, nextCode, saveRecord } from '../services/tempDb.js';

const blank = { nearMissId: '', date: '', source: 'Shop Floor', department: 'Production', category: 'Near Miss', description: '', riskLevel: 'Medium', actionRequired: '', responsiblePerson: '', targetDate: '', status: 'Open', remarks: '' };

export default function NearMissEntry({ onSaved }) {
  const [form, setForm] = useState(blank);
  const [records, setRecords] = useState([]);
  const [message, setMessage] = useState('');
  useEffect(() => setRecords(getRecords('nearMiss') || []), []);
  const setValue = (field, value) => { setForm((current) => ({ ...current, [field]: value })); setMessage(''); };
  const save = (event) => {
    event.preventDefault();
    const date = form.date ? new Date(form.date) : new Date();
    const record = saveRecord('nearMiss', { ...form, nearMissId: form.nearMissId || nextCode('NM', records, 'nearMissId'), year: date.getFullYear(), month: date.getMonth() + 1 });
    const next = [record, ...records.filter((item) => item.id !== record.id)];
    setRecords(next); setForm(blank); setMessage(`Saved ${record.nearMissId}`); onSaved?.();
  };
  return <section className="page-shell"><div className="page-title-row"><div><p className="eyebrow">Data Entry / HSE</p><h1>Near Miss / Unsafe Entry</h1><p>Capture near misses, unsafe acts, unsafe conditions and required follow-up actions.</p></div><button className="primary-btn" onClick={save}>Save Record</button></div>{message && <div className="success-message">{message}</div>}<div className="entry-layout"><form onSubmit={save} className="form-stack"><Section title="Observation Details"><Field label="Date" required><input type="date" value={form.date} onChange={(e) => setValue('date', e.target.value)} /></Field><Field label="Source"><select value={form.source} onChange={(e) => setValue('source', e.target.value)}><option>HSE Team</option><option>Shop Floor</option><option>Supervisor</option><option>Audit</option><option>Other</option></select></Field><Field label="Department"><select value={form.department} onChange={(e) => setValue('department', e.target.value)}>{departments.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Category"><select value={form.category} onChange={(e) => setValue('category', e.target.value)}><option>Near Miss</option><option>Unsafe Act</option><option>Unsafe Condition</option><option>Safety Observation</option></select></Field><Field label="Description" span={2} required><textarea value={form.description} onChange={(e) => setValue('description', e.target.value)} placeholder="Describe what was observed" /></Field></Section><Section title="Action Tracking"><Field label="Risk Level"><select value={form.riskLevel} onChange={(e) => setValue('riskLevel', e.target.value)}><option>Low</option><option>Medium</option><option>High</option><option>Critical</option></select></Field><Field label="Responsible Person"><input value={form.responsiblePerson} onChange={(e) => setValue('responsiblePerson', e.target.value)} /></Field><Field label="Target Date"><input type="date" value={form.targetDate} onChange={(e) => setValue('targetDate', e.target.value)} /></Field><Field label="Status"><select value={form.status} onChange={(e) => setValue('status', e.target.value)}><option>Open</option><option>In Progress</option><option>Completed</option><option>Verified</option></select></Field><Field label="Action Required" span={2}><textarea value={form.actionRequired} onChange={(e) => setValue('actionRequired', e.target.value)} /></Field></Section></form><aside className="side-panel"><div className="mini-card emphasis"><span>Total Observations</span><strong>{records.length}</strong></div><div className="recent-card"><h3>Recent</h3>{records.slice(0, 8).map((record) => <button className="recent-row clickable" key={record.id} onClick={() => setForm(record)}><b>{record.nearMissId}</b><span>{record.department}</span><StatusBadge value={record.status} /></button>)}</div></aside></div></section>;
}
