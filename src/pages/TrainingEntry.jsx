import { useEffect, useMemo, useState } from 'react';
import {
  attendanceStatuses,
  departments,
  effectivenessStatuses,
  locations,
  trainingCategories,
  trainingTypes
} from '../data/masterData.js';
import { exportTableCsv, exportTableJson, getRecords, nextCode, saveRecord } from '../services/tempDb.js';
import { Field, Section, StatusBadge, ValidationPanel } from '../components/ui.jsx';

const blankTraining = {
  id: '',
  trainingId: '',
  trainingDate: '',
  trainingTopic: '',
  trainingCategory: 'Safety Induction',
  trainingType: 'Classroom',
  trainingHours: '',
  participantCount: '',
  trainerName: '',
  trainerType: 'Internal',
  department: 'Production',
  location: 'Main Site',
  targetAudience: '',
  objective: '',
  materialsCovered: '',
  attendanceStatus: 'Completed',
  attendanceEvidence: '',
  effectivenessCheck: 'Pending',
  assessmentScore: '',
  nextRefresherDate: '',
  remarks: ''
};

export default function TrainingEntry({ onSaved }) {
  const [form, setForm] = useState(blankTraining);
  const [records, setRecords] = useState([]);
  const [errors, setErrors] = useState([]);
  const [message, setMessage] = useState('');

  useEffect(() => setRecords(getRecords('trainings') || []), []);

  const totalHours = useMemo(() => records.reduce((sum, item) => sum + Number(item.trainingHours || 0), 0), [records]);
  const totalParticipants = useMemo(() => records.reduce((sum, item) => sum + Number(item.participantCount || 0), 0), [records]);
  const totalManHours = useMemo(() => records.reduce((sum, item) => sum + Number(item.trainingHours || 0) * Number(item.participantCount || 0), 0), [records]);
  const currentManHours = Number(form.trainingHours || 0) * Number(form.participantCount || 0);

  const setValue = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors([]);
    setMessage('');
  };

  const validate = () => {
    const nextErrors = [];
    if (!form.trainingDate) nextErrors.push('Training date is required.');
    if (!form.trainingTopic.trim()) nextErrors.push('Training topic is required.');
    if (!form.trainingHours) nextErrors.push('Training hours is required.');
    if (!form.participantCount) nextErrors.push('No. of participants is required.');
    if (!form.trainerName.trim()) nextErrors.push('Trainer name is required.');
    setErrors(nextErrors);
    return nextErrors.length === 0;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate()) return;

    const prepared = {
      ...form,
      trainingId: form.trainingId || nextCode('TRN', records, 'trainingId'),
      year: new Date(form.trainingDate).getFullYear(),
      month: new Date(form.trainingDate).getMonth() + 1,
      totalManHours: currentManHours
    };

    const saved = saveRecord('trainings', prepared);
    const updated = getRecords('trainings');
    setRecords(updated);
    setForm(blankTraining);
    setMessage(`${saved.trainingId} saved successfully.`);
    onSaved?.();
  };

  const loadRecord = (record) => {
    setForm({ ...blankTraining, ...record });
    setMessage(`${record.trainingId} loaded for update.`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const clearForm = () => {
    setForm(blankTraining);
    setErrors([]);
    setMessage('Form cleared.');
  };

  return (
    <section className="page-shell">
      <div className="page-title-row">
        <div>
          <p className="eyebrow">Data Entry / Training Management</p>
          <h1>Training Entry</h1>
          <p>Professional training record based on your Training Excel data with extra HSE app fields.</p>
        </div>
        <div className="title-actions">
          <button className="secondary-btn" onClick={() => exportTableCsv('trainings')}>Export CSV</button>
          <button className="secondary-btn" onClick={() => exportTableJson('trainings')}>Export JSON</button>
          <button className="ghost-btn" onClick={clearForm}>Clear</button>
          <button className="primary-btn" form="training-form">{form.id ? 'Update Training' : 'Save Training'}</button>
        </div>
      </div>

      {message && <div className="success-message">{message}</div>}
      <ValidationPanel errors={errors} />

      <div className="content-split compact">
        <form id="training-form" className="entry-form" onSubmit={handleSubmit}>
          <Section title="1. Training Information" note="Date, training topic, category, hours and participants match your Excel structure.">
            <Field label="Training ID">
              <input value={form.trainingId} placeholder="Auto: TRN-2026-0001" onChange={(e) => setValue('trainingId', e.target.value)} />
            </Field>
            <Field label="Training Date" required>
              <input type="date" value={form.trainingDate} onChange={(e) => setValue('trainingDate', e.target.value)} />
            </Field>
            <Field label="Training Topic" span={2} required>
              <input value={form.trainingTopic} placeholder="Fire safety / PPE / chemical handling" onChange={(e) => setValue('trainingTopic', e.target.value)} />
            </Field>
            <Field label="Training Category">
              <select value={form.trainingCategory} onChange={(e) => setValue('trainingCategory', e.target.value)}>
                {trainingCategories.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Training Type">
              <select value={form.trainingType} onChange={(e) => setValue('trainingType', e.target.value)}>
                {trainingTypes.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Training Hours" required>
              <input type="number" min="0" step="0.25" value={form.trainingHours} placeholder="1.5" onChange={(e) => setValue('trainingHours', e.target.value)} />
            </Field>
            <Field label="No. of Participants" required>
              <input type="number" min="0" value={form.participantCount} placeholder="20" onChange={(e) => setValue('participantCount', e.target.value)} />
            </Field>
            <div className="calculated-box">
              <span>Training Man-hours</span>
              <strong>{currentManHours.toFixed(2)}</strong>
              <small>Hours × participants</small>
            </div>
          </Section>

          <Section title="2. Trainer & Audience">
            <Field label="Trainer Name" required>
              <input value={form.trainerName} placeholder="Trainer / facilitator" onChange={(e) => setValue('trainerName', e.target.value)} />
            </Field>
            <Field label="Trainer Type">
              <select value={form.trainerType} onChange={(e) => setValue('trainerType', e.target.value)}>
                <option>Internal</option>
                <option>External</option>
                <option>Contractor</option>
              </select>
            </Field>
            <Field label="Department">
              <select value={form.department} onChange={(e) => setValue('department', e.target.value)}>
                {departments.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Location">
              <select value={form.location} onChange={(e) => setValue('location', e.target.value)}>
                {locations.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Target Audience" span={2}>
              <input value={form.targetAudience} placeholder="Operators / supervisors / contractors" onChange={(e) => setValue('targetAudience', e.target.value)} />
            </Field>
          </Section>

          <Section title="3. Training Content & Evidence">
            <Field label="Training Objective" span={2}>
              <textarea value={form.objective} placeholder="Purpose and learning objective" onChange={(e) => setValue('objective', e.target.value)} />
            </Field>
            <Field label="Materials Covered" span={2}>
              <textarea value={form.materialsCovered} placeholder="SOP / risk assessment / emergency procedure / PPE rules" onChange={(e) => setValue('materialsCovered', e.target.value)} />
            </Field>
            <Field label="Attendance Status">
              <select value={form.attendanceStatus} onChange={(e) => setValue('attendanceStatus', e.target.value)}>
                {attendanceStatuses.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Attendance Evidence">
              <input value={form.attendanceEvidence} placeholder="Attendance sheet / photo / file reference" onChange={(e) => setValue('attendanceEvidence', e.target.value)} />
            </Field>
            <Field label="Effectiveness Check">
              <select value={form.effectivenessCheck} onChange={(e) => setValue('effectivenessCheck', e.target.value)}>
                {effectivenessStatuses.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Assessment Score %">
              <input type="number" min="0" max="100" value={form.assessmentScore} placeholder="85" onChange={(e) => setValue('assessmentScore', e.target.value)} />
            </Field>
            <Field label="Next Refresher Date">
              <input type="date" value={form.nextRefresherDate} onChange={(e) => setValue('nextRefresherDate', e.target.value)} />
            </Field>
            <Field label="Remarks" span={2}>
              <textarea value={form.remarks} placeholder="Additional notes" onChange={(e) => setValue('remarks', e.target.value)} />
            </Field>
          </Section>
        </form>

        <aside className="side-panel sticky-panel">
          <div className="mini-card emphasis">
            <span>Total Training Hours</span>
            <strong>{totalHours.toFixed(2)}</strong>
            <p>Saved sessions</p>
          </div>
          <div className="mini-card-grid">
            <div className="mini-card small"><span>Participants</span><strong>{totalParticipants}</strong></div>
            <div className="mini-card small"><span>Man-hours</span><strong>{totalManHours.toFixed(1)}</strong></div>
          </div>
          <div className="recent-card">
            <h3>Recent Training Records</h3>
            {records.length === 0 ? <p className="empty-text">No records saved yet.</p> : records.slice(0, 8).map((record) => (
              <button className="recent-row clickable" key={record.id} onClick={() => loadRecord(record)}>
                <b>{record.trainingId}</b>
                <span>{record.trainingTopic}</span>
                <StatusBadge value={`${record.trainingHours} h`} />
              </button>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
}
