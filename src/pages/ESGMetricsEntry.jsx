import { useEffect, useMemo, useState } from 'react';
import { departments, esgCategories, esgMetricNames, locations, periods, units } from '../data/masterData.js';
import { exportTableCsv, exportTableJson, getRecords, nextCode, saveRecord } from '../services/tempDb.js';
import { Field, Section, StatusBadge, ValidationPanel } from '../components/ui.jsx';

const blankMetric = {
  id: '',
  metricId: '',
  metricName: 'GHG Emission',
  metricCategory: 'Environmental',
  year: String(new Date().getFullYear()),
  period: 'Jan',
  value: '',
  unit: 'Count',
  targetValue: '',
  standardValue: '',
  location: 'Main Site',
  department: 'Production',
  dataSource: '',
  owner: '',
  evidenceRef: '',
  actionRequired: 'No',
  actionNote: '',
  remarks: ''
};

function getTargetStatus(value, target) {
  if (value === '' || target === '') return 'No Target';
  const numericValue = Number(value);
  const numericTarget = Number(target);
  if (Number.isNaN(numericValue) || Number.isNaN(numericTarget)) return 'No Target';
  if (numericValue <= numericTarget) return 'On Track';
  return 'Above Target';
}

export default function ESGMetricsEntry({ onSaved }) {
  const [form, setForm] = useState(blankMetric);
  const [records, setRecords] = useState([]);
  const [errors, setErrors] = useState([]);
  const [message, setMessage] = useState('');

  useEffect(() => setRecords(getRecords('esgMetrics') || []), []);

  const status = useMemo(() => getTargetStatus(form.value, form.targetValue), [form.value, form.targetValue]);
  const environmentalCount = records.filter((item) => item.metricCategory === 'Environmental').length;
  const socialCount = records.filter((item) => item.metricCategory === 'Social').length;
  const governanceCount = records.filter((item) => item.metricCategory === 'Governance').length;
  const safetyCount = records.filter((item) => item.metricCategory === 'Safety').length;

  const setValue = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors([]);
    setMessage('');
  };

  const validate = () => {
    const nextErrors = [];
    if (!form.metricName.trim()) nextErrors.push('Metric name is required.');
    if (!form.year) nextErrors.push('Year is required.');
    if (!form.period.trim()) nextErrors.push('Period is required.');
    if (form.value === '') nextErrors.push('Metric value is required.');
    if (!form.owner.trim()) nextErrors.push('Metric owner is required.');
    if (!form.dataSource.trim()) nextErrors.push('Data source is required.');
    setErrors(nextErrors);
    return nextErrors.length === 0;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate()) return;

    const prepared = {
      ...form,
      metricId: form.metricId || nextCode('ESG', records, 'metricId'),
      month: form.period,
      targetStatus: status
    };

    const saved = saveRecord('esgMetrics', prepared);
    const updated = getRecords('esgMetrics');
    setRecords(updated);
    setForm(blankMetric);
    setMessage(`${saved.metricId} saved successfully.`);
    onSaved?.();
  };

  const loadRecord = (record) => {
    setForm({ ...blankMetric, ...record });
    setMessage(`${record.metricId} loaded for update.`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const clearForm = () => {
    setForm(blankMetric);
    setErrors([]);
    setMessage('Form cleared.');
  };

  return (
    <section className="page-shell">
      <div className="page-title-row">
        <div>
          <p className="eyebrow">Data Entry / ESG Management</p>
          <h1>ESG Metrics Entry</h1>
          <p>Normalized single-table ESG data entry for GHG, waste, noise, safety and employee concern metrics.</p>
        </div>
        <div className="title-actions">
          <button className="secondary-btn" onClick={() => exportTableCsv('esgMetrics')}>Export CSV</button>
          <button className="secondary-btn" onClick={() => exportTableJson('esgMetrics')}>Export JSON</button>
          <button className="ghost-btn" onClick={clearForm}>Clear</button>
          <button className="primary-btn" form="esg-form">{form.id ? 'Update Metric' : 'Save Metric'}</button>
        </div>
      </div>

      {message && <div className="success-message">{message}</div>}
      <ValidationPanel errors={errors} />

      <div className="content-split compact">
        <form id="esg-form" className="entry-form" onSubmit={handleSubmit}>
          <Section title="1. Metric Identity" note="This structure converts scattered ESG Excel blocks into a clean database table.">
            <Field label="Metric ID">
              <input value={form.metricId} placeholder="Auto: ESG-2026-0001" onChange={(e) => setValue('metricId', e.target.value)} />
            </Field>
            <Field label="Metric Category">
              <select value={form.metricCategory} onChange={(e) => setValue('metricCategory', e.target.value)}>
                {esgCategories.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Metric Name" span={2} required>
              <select value={form.metricName} onChange={(e) => setValue('metricName', e.target.value)}>
                {esgMetricNames.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Year" required>
              <input type="number" min="2000" max="2100" value={form.year} onChange={(e) => setValue('year', e.target.value)} />
            </Field>
            <Field label="Period" required>
              <select value={form.period} onChange={(e) => setValue('period', e.target.value)}>
                {periods.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
          </Section>

          <Section title="2. Metric Value & Target">
            <Field label="Value" required>
              <input type="number" step="0.001" value={form.value} placeholder="0.55" onChange={(e) => setValue('value', e.target.value)} />
            </Field>
            <Field label="Unit">
              <select value={form.unit} onChange={(e) => setValue('unit', e.target.value)}>
                {units.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Target Value">
              <input type="number" step="0.001" value={form.targetValue} placeholder="0.50" onChange={(e) => setValue('targetValue', e.target.value)} />
            </Field>
            <Field label="Standard / Limit Value">
              <input type="number" step="0.001" value={form.standardValue} placeholder="Internal / legal limit" onChange={(e) => setValue('standardValue', e.target.value)} />
            </Field>
            <div className={`calculated-box status-${status.toLowerCase().replaceAll(' ', '-')}`}>
              <span>Target Status</span>
              <strong>{status}</strong>
              <small>Value compared with target</small>
            </div>
          </Section>

          <Section title="3. Ownership & Source">
            <Field label="Location">
              <select value={form.location} onChange={(e) => setValue('location', e.target.value)}>
                {locations.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Department">
              <select value={form.department} onChange={(e) => setValue('department', e.target.value)}>
                {departments.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Data Source" required>
              <input value={form.dataSource} placeholder="Meter reading / report / invoice / monitoring log" onChange={(e) => setValue('dataSource', e.target.value)} />
            </Field>
            <Field label="Metric Owner" required>
              <input value={form.owner} placeholder="Responsible person" onChange={(e) => setValue('owner', e.target.value)} />
            </Field>
            <Field label="Evidence Reference">
              <input value={form.evidenceRef} placeholder="File / photo / report reference" onChange={(e) => setValue('evidenceRef', e.target.value)} />
            </Field>
            <Field label="Action Required">
              <select value={form.actionRequired} onChange={(e) => setValue('actionRequired', e.target.value)}>
                <option>No</option>
                <option>Yes</option>
                <option>Monitor</option>
              </select>
            </Field>
            <Field label="Action Note" span={2}>
              <textarea value={form.actionNote} placeholder="Improvement action if target is exceeded" onChange={(e) => setValue('actionNote', e.target.value)} />
            </Field>
            <Field label="Remarks" span={2}>
              <textarea value={form.remarks} placeholder="Additional notes" onChange={(e) => setValue('remarks', e.target.value)} />
            </Field>
          </Section>
        </form>

        <aside className="side-panel sticky-panel">
          <div className="mini-card emphasis">
            <span>Total ESG Records</span>
            <strong>{records.length}</strong>
            <p>Temporary normalized DB</p>
          </div>
          <div className="mini-card-grid four">
            <div className="mini-card small"><span>Env</span><strong>{environmentalCount}</strong></div>
            <div className="mini-card small"><span>Social</span><strong>{socialCount}</strong></div>
            <div className="mini-card small"><span>Gov</span><strong>{governanceCount}</strong></div>
            <div className="mini-card small"><span>Safety</span><strong>{safetyCount}</strong></div>
          </div>
          <div className="recent-card">
            <h3>Recent ESG Records</h3>
            {records.length === 0 ? <p className="empty-text">No records saved yet.</p> : records.slice(0, 8).map((record) => (
              <button className="recent-row clickable" key={record.id} onClick={() => loadRecord(record)}>
                <b>{record.metricId}</b>
                <span>{record.metricName} · {record.period} {record.year}</span>
                <StatusBadge value={record.targetStatus || `${record.value} ${record.unit}`} />
              </button>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
}
