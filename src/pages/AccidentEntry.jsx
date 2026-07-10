import { useEffect, useMemo, useState } from 'react';
import {
  accidentTypes,
  bodyParts,
  caStatuses,
  departments,
  incidentCategories,
  injuryTypes,
  likelihoodOptions,
  locations,
  recordabilities,
  rootCauseCategories,
  rootCauseSubCategories,
  severityOptions,
  shifts,
  treatmentLevels,
  verificationStatuses
} from '../data/masterData.js';
import {
  calculateRiskScore,
  exportTableCsv,
  exportTableJson,
  getActionPriority,
  getRecords,
  nextCode,
  saveRecord
} from '../services/tempDb.js';
import { Field, Section, StatusBadge, ValidationPanel } from '../components/ui.jsx';

const blankForm = {
  id: '',
  caseId: '',
  incidentCategory: 'Workplace Injury',
  recordability: 'Non-recordable',
  department: 'Production',
  shift: 'Day',
  location: 'Production Floor',
  accidentDate: '',
  accidentTime: '',
  lineMachine: '',
  exactLocation: '',
  employeeName: '',
  employeeNo: '',
  jobTitle: '',
  supervisor: '',
  reporterName: '',
  witnessName: '',
  accidentType: 'First Aid',
  injuryType: 'Cut / Laceration',
  bodyPart: 'Hand',
  treatmentLevel: 'First Aid',
  doctorHospital: '',
  lostTimeHours: '',
  lostTimeClassification: 'Not an LTI',
  daysAwayFromWork: '',
  restrictedWorkDays: '',
  medicalExpenseAmount: '',
  downtimeHours: '',
  whatDoing: '',
  accidentDescription: '',
  objectInvolved: '',
  immediateAction: '',
  severity: '1',
  potentialSeverity: '1',
  likelihood: '1',
  immediateCause: '',
  rootCauseCategory: 'Unsafe Act',
  rootCauseSubCategory: 'Not wearing PPE',
  fiveWhy: '',
  correctiveAction: '',
  preventiveAction: '',
  actionOwner: '',
  targetDate: '',
  caStatus: 'Open',
  verificationStatus: 'Pending',
  evidenceRef: '',
  remarks: '',
  approvalStatus: 'Draft'
};

export default function AccidentEntry({ onSaved }) {
  const [form, setForm] = useState(blankForm);
  const [records, setRecords] = useState([]);
  const [errors, setErrors] = useState([]);
  const [message, setMessage] = useState('');

  useEffect(() => setRecords(getRecords('accidents') || []), []);

  const risk = useMemo(() => calculateRiskScore(form.severity, form.likelihood), [form.severity, form.likelihood]);
  const openActions = records.filter((record) => ['Open', 'In Progress', 'Overdue'].includes(record.caStatus)).length;

  const setValue = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors([]);
    setMessage('');
  };

  const validate = () => {
    const nextErrors = [];
    if (!form.accidentDate) nextErrors.push('Accident date is required.');
    if (!form.employeeName.trim()) nextErrors.push('Employee name is required.');
    if (!form.accidentDescription.trim()) nextErrors.push('What happened / incident description is required.');
    if (form.lostTimeClassification === 'Lost Time Injury (LTI)' && String(form.recordability).toLowerCase().includes('non-recordable')) nextErrors.push('An LTI cannot be classified as Non-recordable. Update Recordability first.');
    if (form.lostTimeClassification === 'Lost Time Injury (LTI)' && Number(form.daysAwayFromWork || 0) <= 0) nextErrors.push('Days away from work is required for an LTI.');
    if (!form.correctiveAction.trim()) nextErrors.push('Corrective action is required.');
    if (!form.actionOwner.trim()) nextErrors.push('Action owner is required.');
    if (!form.targetDate) nextErrors.push('Target date is required.');
    setErrors(nextErrors);
    return nextErrors.length === 0;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate()) return;

    const dateObj = new Date(form.accidentDate);
    const prepared = {
      ...form,
      caseId: form.caseId || nextCode('ACC', records, 'caseId'),
      year: dateObj.getFullYear(),
      month: dateObj.getMonth() + 1,
      riskScore: risk.score,
      riskLevel: risk.level,
      riskAction: getActionPriority(risk.level),
      isLti: form.lostTimeClassification === 'Lost Time Injury (LTI)',
      calculatedRiskLevel: risk.level
    };

    const saved = saveRecord('accidents', prepared);
    const updated = getRecords('accidents');
    setRecords(updated);
    setForm(blankForm);
    setMessage(`${saved.caseId} saved successfully.`);
    onSaved?.();
  };

  const loadRecord = (record) => {
    setForm({ ...blankForm, ...record });
    setMessage(`${record.caseId} loaded for update.`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const clearForm = () => {
    setForm(blankForm);
    setErrors([]);
    setMessage('Form cleared.');
  };

  return (
    <section className="page-shell">
      <div className="page-title-row">
        <div>
          <p className="eyebrow">Data Entry / Accident Management</p>
          <h1>Accident Entry</h1>
          <p>Professional incident report with investigation, risk score, root cause, CAPA and verification details.</p>
        </div>
        <div className="title-actions">
          <button className="secondary-btn" onClick={() => exportTableCsv('accidents')}>Export CSV</button>
          <button className="secondary-btn" onClick={() => exportTableJson('accidents')}>Export JSON</button>
          <button className="ghost-btn" onClick={clearForm}>Clear</button>
          <button className="primary-btn" form="accident-form">{form.id ? 'Update Accident' : 'Save Accident'}</button>
        </div>
      </div>

      {message && <div className="success-message">{message}</div>}
      <ValidationPanel errors={errors} />

      <div className="content-split">
        <form id="accident-form" className="entry-form" onSubmit={handleSubmit}>
          <Section title="1. Case Information" note="Auto case ID can be generated by leaving Case ID blank.">
            <Field label="Case ID">
              <input value={form.caseId} placeholder="Auto: ACC-2026-0001" onChange={(e) => setValue('caseId', e.target.value)} />
            </Field>
            <Field label="Incident Category" required>
              <select value={form.incidentCategory} onChange={(e) => setValue('incidentCategory', e.target.value)}>
                {incidentCategories.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Recordability">
              <select value={form.recordability} onChange={(e) => setValue('recordability', e.target.value)}>
                {recordabilities.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Department" required>
              <select value={form.department} onChange={(e) => setValue('department', e.target.value)}>
                {departments.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Shift">
              <select value={form.shift} onChange={(e) => setValue('shift', e.target.value)}>
                {shifts.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Site / Location">
              <select value={form.location} onChange={(e) => setValue('location', e.target.value)}>
                {locations.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Date" required>
              <input type="date" value={form.accidentDate} onChange={(e) => setValue('accidentDate', e.target.value)} />
            </Field>
            <Field label="Time">
              <input type="time" value={form.accidentTime} onChange={(e) => setValue('accidentTime', e.target.value)} />
            </Field>
            <Field label="Line / Machine">
              <input value={form.lineMachine} placeholder="Kneader / 200 Line" onChange={(e) => setValue('lineMachine', e.target.value)} />
            </Field>
            <Field label="Exact Location" span={2}>
              <input value={form.exactLocation} placeholder="Plant area / workstation / process location" onChange={(e) => setValue('exactLocation', e.target.value)} />
            </Field>
          </Section>

          <Section title="2. Injured Person / Reporter Details">
            <Field label="Employee Name" required>
              <input value={form.employeeName} placeholder="Employee name" onChange={(e) => setValue('employeeName', e.target.value)} />
            </Field>
            <Field label="EMP No">
              <input value={form.employeeNo} placeholder="EMP number" onChange={(e) => setValue('employeeNo', e.target.value)} />
            </Field>
            <Field label="Job Title">
              <input value={form.jobTitle} placeholder="Operator / Technician" onChange={(e) => setValue('jobTitle', e.target.value)} />
            </Field>
            <Field label="Supervisor">
              <input value={form.supervisor} placeholder="Supervisor name" onChange={(e) => setValue('supervisor', e.target.value)} />
            </Field>
            <Field label="Reported By">
              <input value={form.reporterName} placeholder="Reporter name" onChange={(e) => setValue('reporterName', e.target.value)} />
            </Field>
            <Field label="Witness">
              <input value={form.witnessName} placeholder="Witness name" onChange={(e) => setValue('witnessName', e.target.value)} />
            </Field>
          </Section>

          <Section title="3. Incident & Injury Details" note="Narrative fields are used later for accident report generation.">
            <Field label="Accident Type">
              <select value={form.accidentType} onChange={(e) => setValue('accidentType', e.target.value)}>
                {accidentTypes.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Injury Type">
              <select value={form.injuryType} onChange={(e) => setValue('injuryType', e.target.value)}>
                {injuryTypes.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Body Part">
              <select value={form.bodyPart} onChange={(e) => setValue('bodyPart', e.target.value)}>
                {bodyParts.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Treatment Level">
              <select value={form.treatmentLevel} onChange={(e) => setValue('treatmentLevel', e.target.value)}>
                {treatmentLevels.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Doctor / Hospital">
              <input value={form.doctorHospital} placeholder="Clinic / hospital / doctor" onChange={(e) => setValue('doctorHospital', e.target.value)} />
            </Field>
            <Field label="Lost Time Hours">
              <input type="number" min="0" step="0.25" value={form.lostTimeHours} placeholder="0" onChange={(e) => setValue('lostTimeHours', e.target.value)} />
            </Field>
            <Field label="Lost Time Classification">
              <select value={form.lostTimeClassification} onChange={(e) => setValue('lostTimeClassification', e.target.value)}>
                <option>Not an LTI</option>
                <option>Lost Time Injury (LTI)</option>
              </select>
            </Field>
            <Field label="Days Away From Work">
              <input type="number" min="0" step="1" value={form.daysAwayFromWork} placeholder="0" onChange={(e) => setValue('daysAwayFromWork', e.target.value)} />
            </Field>
            <Field label="Restricted Work Days">
              <input type="number" min="0" value={form.restrictedWorkDays} placeholder="0" onChange={(e) => setValue('restrictedWorkDays', e.target.value)} />
            </Field>
            <Field label="Medical Expense LKR">
              <input type="number" min="0" step="0.01" value={form.medicalExpenseAmount} placeholder="0.00" onChange={(e) => setValue('medicalExpenseAmount', e.target.value)} />
            </Field>
            <Field label="Downtime Hours">
              <input type="number" min="0" step="0.25" value={form.downtimeHours} placeholder="0" onChange={(e) => setValue('downtimeHours', e.target.value)} />
            </Field>
            <Field label="Object / Substance Involved">
              <input value={form.objectInvolved} placeholder="Machine / chemical / tool / material" onChange={(e) => setValue('objectInvolved', e.target.value)} />
            </Field>
            <Field label="What was employee doing?" span={2}>
              <textarea value={form.whatDoing} placeholder="Describe the task before incident." onChange={(e) => setValue('whatDoing', e.target.value)} />
            </Field>
            <Field label="What happened?" span={2} required>
              <textarea value={form.accidentDescription} placeholder="Full incident description." onChange={(e) => setValue('accidentDescription', e.target.value)} />
            </Field>
            <Field label="Immediate Action Taken" span={2}>
              <textarea value={form.immediateAction} placeholder="First aid / isolation / stop work / area secured" onChange={(e) => setValue('immediateAction', e.target.value)} />
            </Field>
          </Section>

          <Section title="4. Risk Assessment" note="Risk Score = Severity × Likelihood. The app calculates this automatically.">
            <Field label="Actual Severity">
              <select value={form.severity} onChange={(e) => setValue('severity', e.target.value)}>
                {severityOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </Field>
            <Field label="Potential Severity">
              <select value={form.potentialSeverity} onChange={(e) => setValue('potentialSeverity', e.target.value)}>
                {severityOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </Field>
            <Field label="Likelihood">
              <select value={form.likelihood} onChange={(e) => setValue('likelihood', e.target.value)}>
                {likelihoodOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </Field>
            <div className={`risk-box risk-${risk.level.toLowerCase().replaceAll(' ', '-')}`}>
              <span>Risk Score</span>
              <strong>{risk.score}</strong>
              <em>{risk.level}</em>
              <small>{getActionPriority(risk.level)}</small>
            </div>
          </Section>

          <Section title="5. Root Cause Investigation">
            <Field label="Immediate Cause" span={2}>
              <input value={form.immediateCause} placeholder="Unsafe act / machine issue / PPE not used" onChange={(e) => setValue('immediateCause', e.target.value)} />
            </Field>
            <Field label="Root Cause Category">
              <select value={form.rootCauseCategory} onChange={(e) => setValue('rootCauseCategory', e.target.value)}>
                {rootCauseCategories.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="Root Cause Sub Category">
              <select value={form.rootCauseSubCategory} onChange={(e) => setValue('rootCauseSubCategory', e.target.value)}>
                {rootCauseSubCategories.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Field>
            <Field label="5 Why Analysis" span={2}>
              <textarea value={form.fiveWhy} placeholder="Why 1... Why 2... Why 3... Why 4... Why 5..." onChange={(e) => setValue('fiveWhy', e.target.value)} />
            </Field>
          </Section>

          <Section title="6. Corrective / Preventive Action">
            <Field label="Corrective Action" span={2} required>
              <textarea value={form.correctiveAction} placeholder="Immediate correction or containment action." onChange={(e) => setValue('correctiveAction', e.target.value)} />
            </Field>
            <Field label="Preventive Action" span={2}>
              <textarea value={form.preventiveAction} placeholder="Long-term action to prevent recurrence." onChange={(e) => setValue('preventiveAction', e.target.value)} />
            </Field>
            <Field label="Action Owner" required>
              <input value={form.actionOwner} placeholder="Responsible person" onChange={(e) => setValue('actionOwner', e.target.value)} />
            </Field>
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
            <Field label="Evidence Reference" span={2}>
              <input value={form.evidenceRef} placeholder="Photo / file reference. Upload feature can be added in next phase." onChange={(e) => setValue('evidenceRef', e.target.value)} />
            </Field>
            <Field label="Remarks" span={2}>
              <textarea value={form.remarks} placeholder="Additional notes" onChange={(e) => setValue('remarks', e.target.value)} />
            </Field>
          </Section>
        </form>

        <aside className="side-panel sticky-panel">
          <div className={`mini-card emphasis risk-${risk.level.toLowerCase().replaceAll(' ', '-')}`}>
            <span>Current Risk</span>
            <strong>{risk.score}</strong>
            <p>{risk.level}</p>
          </div>
          <div className="mini-card-grid">
            <div className="mini-card small"><span>Saved</span><strong>{records.length}</strong></div>
            <div className="mini-card small"><span>Open CA</span><strong>{openActions}</strong></div>
          </div>
          <div className="recent-card">
            <h3>Recent Accident Records</h3>
            {records.length === 0 ? <p className="empty-text">No records saved yet.</p> : records.slice(0, 8).map((record) => (
              <button className="recent-row clickable" key={record.id} onClick={() => loadRecord(record)}>
                <b>{record.caseId}</b>
                <span>{record.employeeName || 'No employee'} · {record.department}</span>
                <StatusBadge value={record.riskLevel} />
              </button>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
}
