import { useEffect, useMemo, useState } from 'react';
import { departments, periods } from '../data/masterData.js';
import { Field, Section, StatusBadge, ValidationPanel } from '../components/ui.jsx';
import { getRecords, nextCode, saveRecord } from '../services/tempDb.js';

const blank = {
  id: '', workingHourId: '', year: new Date().getFullYear(), month: new Date().getMonth() + 1,
  period: '', department: 'Production', workingHours: '', regularHours: '', overtimeHours: '',
  employeeCount: '', daysWorked: '', remarks: ''
};

export default function WorkingHoursEntry({ onSaved }) {
  const [form, setForm] = useState(blank);
  const [records, setRecords] = useState([]);
  const [errors, setErrors] = useState([]);
  const [message, setMessage] = useState('');
  useEffect(() => setRecords(getRecords('workingHours') || []), []);
  const totalHours = useMemo(() => records.reduce((sum, row) => sum + Number(row.workingHours || 0), 0), [records]);
  const setValue = (field, value) => { setForm((current) => ({ ...current, [field]: value })); setMessage(''); setErrors([]); };
  const validate = () => {
    const next = [];
    if (!form.year || Number(form.year) < 2000) next.push('Valid year is required.');
    if (!form.month || Number(form.month) < 1 || Number(form.month) > 12) next.push('Month must be between 1 and 12.');
    if (!form.department) next.push('Department is required.');
    if (Number(form.workingHours || 0) <= 0) next.push('Working hours must be greater than zero.');
    if (Number(form.employeeCount || 0) <= 0) next.push('Employee count is required for management exposure analysis.');
    if (Number(form.daysWorked || 0) <= 0) next.push('Days worked is required for management exposure analysis.');
    setErrors(next);
    return next.length === 0;
  };
  const save = (event) => {
    event.preventDefault();
    if (!validate()) return;
    const record = saveRecord('workingHours', { ...form, workingHourId: form.workingHourId || nextCode('WH', records, 'workingHourId') });
    setRecords(getRecords('workingHours') || []);
    setForm(blank);
    setMessage(`Saved ${record.workingHourId}`);
    onSaved?.();
  };
  const load = (record) => { setForm({ ...blank, ...record }); setMessage(`${record.workingHourId} loaded for update.`); };
  return <section className="page-shell"><div className="page-title-row"><div><p className="eyebrow">Data Entry / HSE Exposure</p><h1>Working Hours Entry</h1><p>Maintain company or department exposure hours. Department-level rates remain N/A until matching department hours are entered.</p></div><button className="primary-btn" form="working-hours-form">{form.id ? 'Update Working Hours' : 'Save Working Hours'}</button></div>{message && <div className="success-message">{message}</div>}<ValidationPanel errors={errors} /><div className="entry-layout"><form id="working-hours-form" onSubmit={save} className="form-stack"><Section title="Period & Department" note="Use All Departments only for company-wide exposure. Add separate department rows for department TRIR/LTIFR."><Field label="Working Hour ID"><input value={form.workingHourId} placeholder="Auto: WH-2026-0001" onChange={(e) => setValue('workingHourId', e.target.value)} /></Field><Field label="Year" required><input type="number" value={form.year} onChange={(e) => setValue('year', e.target.value)} /></Field><Field label="Month" required><input type="number" min="1" max="12" value={form.month} onChange={(e) => setValue('month', e.target.value)} /></Field><Field label="Period"><select value={form.period} onChange={(e) => setValue('period', e.target.value)}><option value="">Select</option>{periods.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Department" required><select value={form.department} onChange={(e) => setValue('department', e.target.value)}><option>All Departments</option>{departments.filter((item) => item !== 'All Departments').map((item) => <option key={item}>{item}</option>)}</select></Field></Section><Section title="Exposure Data"><Field label="Working Hours" required><input type="number" min="0" step="0.01" value={form.workingHours} onChange={(e) => setValue('workingHours', e.target.value)} /></Field><Field label="Regular Hours"><input type="number" min="0" step="0.01" value={form.regularHours} onChange={(e) => setValue('regularHours', e.target.value)} /></Field><Field label="Overtime Hours"><input type="number" min="0" step="0.01" value={form.overtimeHours} onChange={(e) => setValue('overtimeHours', e.target.value)} /></Field><Field label="Employee Count" required><input type="number" min="1" value={form.employeeCount} onChange={(e) => setValue('employeeCount', e.target.value)} /></Field><Field label="Days Worked" required><input type="number" min="1" value={form.daysWorked} onChange={(e) => setValue('daysWorked', e.target.value)} /></Field><Field label="Remarks" span={2}><textarea value={form.remarks} onChange={(e) => setValue('remarks', e.target.value)} /></Field></Section></form><aside className="side-panel"><div className="mini-card emphasis"><span>Total Entries</span><strong>{records.length}</strong></div><div className="mini-card small"><span>Total Hours</span><strong>{totalHours.toFixed(1)}</strong></div><div className="recent-card"><h3>Recent Exposure Records</h3>{records.slice(0, 8).map((record) => <button className="recent-row clickable" key={record.id} onClick={() => load(record)}><b>{record.workingHourId}</b><span>{record.department} · {record.year}/{record.month}</span><StatusBadge value={`${Number(record.workingHours || 0).toLocaleString()} h`} /></button>)}</div></aside></div></section>;
}
