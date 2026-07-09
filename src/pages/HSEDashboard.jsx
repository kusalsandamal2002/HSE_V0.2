import { useMemo, useState } from 'react';
import { ChartShell, ComboBarLineChart, DataTable, DonutChart, KpiCard, SimpleBarChart, StackedBarChart, StatusBadge } from '../components/ui.jsx';
import { getRecords, sumBy, formatDate } from '../services/tempDb.js';
import { actionSummary, accidentInjurySummary, departmentAccidentSummary, medicalExpenseByDepartment, monthlyAccidentSummary, rootCauseSummary, trainingByCategory, trainingByMonth } from '../services/analytics.js';

const accidentColumns = [
  { key: 'caseId', label: 'Case ID' },
  { key: 'accidentDate', label: 'Date', render: (r) => formatDate(r.accidentDate) },
  { key: 'department', label: 'Department' },
  { key: 'employeeName', label: 'Employee' },
  { key: 'accidentType', label: 'Type' },
  { key: 'riskLevel', label: 'Risk', render: (r) => <StatusBadge value={r.riskLevel} /> },
  { key: 'caStatus', label: 'CA Status', render: (r) => <StatusBadge value={r.caStatus} /> }
];

const trainingColumns = [
  { key: 'trainingId', label: 'Training ID' },
  { key: 'trainingDate', label: 'Date', render: (r) => formatDate(r.trainingDate) },
  { key: 'trainingTopic', label: 'Topic' },
  { key: 'trainingCategory', label: 'Category' },
  { key: 'trainingHours', label: 'Hours' },
  { key: 'participantCount', label: 'Participants' },
  { key: 'effectivenessCheck', label: 'Effectiveness', render: (r) => <StatusBadge value={r.effectivenessCheck} /> }
];

const actionColumns = [
  { key: 'caseId', label: 'Case ID' },
  { key: 'correctiveAction', label: 'Corrective Action' },
  { key: 'actionOwner', label: 'Owner' },
  { key: 'targetDate', label: 'Target', render: (r) => formatDate(r.targetDate) },
  { key: 'caStatus', label: 'CA Status', render: (r) => <StatusBadge value={r.caStatus} /> },
  { key: 'verificationStatus', label: 'Verification', render: (r) => <StatusBadge value={r.verificationStatus} /> }
];

const rootCauseColumns = [
  { key: 'caseId', label: 'Case ID' },
  { key: 'department', label: 'Department' },
  { key: 'rootCauseCategory', label: 'Root Cause' },
  { key: 'rootCauseSubCategory', label: 'Sub Cause' },
  { key: 'fiveWhy', label: '5 Why' },
  { key: 'riskLevel', label: 'Risk', render: (r) => <StatusBadge value={r.riskLevel} /> }
];

export default function HSEDashboard({ refreshKey }) {
  const [tab, setTab] = useState('overview');
  const data = useMemo(() => {
    refreshKey;
    const accidents = getRecords('accidents') || [];
    const trainings = getRecords('trainings') || [];
    return { accidents, trainings };
  }, [refreshKey]);

  const actions = actionSummary(data.accidents);
  const highRisk = data.accidents.filter((item) => ['High', 'Critical'].includes(item.riskLevel)).length;
  const medicalExpense = sumBy(data.accidents, 'medicalExpenseAmount');

  return (
    <section className="page-shell">
      <div className="page-title-row">
        <div>
          <p className="eyebrow">Dashboard / HSE</p>
          <h1>HSE Dashboard</h1>
          <p>One-page HSE dashboard with Excel-equivalent charts and full data tables.</p>
        </div>
      </div>

      <div className="kpi-grid four">
        <KpiCard label="Total Accidents" value={data.accidents.length} note="Saved accident records" tone="blue" />
        <KpiCard label="Lost Time Hours" value={sumBy(data.accidents, 'lostTimeHours').toFixed(1)} note="From Accident Entry" />
        <KpiCard label="Training Hours" value={sumBy(data.trainings, 'trainingHours').toFixed(1)} note="From Training Entry" tone="success" />
        <KpiCard label="Open Actions" value={actions.open} note={`${highRisk} high / critical risks`} tone="warning" />
      </div>

      <div className="chart-switcher">
        {[
          ['overview', 'Overview Charts'],
          ['accidents', 'Accident Table'],
          ['training', 'Training Table'],
          ['actions', 'Corrective Actions'],
          ['rootCause', 'Root Cause Table']
        ].map(([id, label]) => <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>{label}</button>)}
      </div>

      {tab === 'overview' && (
        <div className="dashboard-layout-premium">
          <div className="dashboard-main-stack">
            <div className="chart-grid">
              <ChartShell title="Department-wise Accident Summary" subtitle="First Aid, Medical and Reportable injury split by department.">
                <StackedBarChart data={departmentAccidentSummary(data.accidents)} keys={['firstAid', 'medical', 'reportable']} />
              </ChartShell>
              <ChartShell title="Root Cause Analysis" subtitle="Root causes captured directly from Accident Entry.">
                <DonutChart data={rootCauseSummary(data.accidents)} centerLabel="Root causes" />
              </ChartShell>
              <ChartShell title="Monthly Accident Trend" subtitle="Monthly accident count with lost hours trend.">
                <ComboBarLineChart data={monthlyAccidentSummary(data.accidents)} barKey="total" lineKey="lostHours" />
              </ChartShell>
              <ChartShell title="Training Category Summary" subtitle="Training sessions and hours from Training Entry.">
                <SimpleBarChart data={trainingByCategory(data.trainings)} valueKey="hours" unit=" h" />
              </ChartShell>
            </div>
          </div>
          <aside className="dashboard-side-stack">
            <div className="mini-card emphasis"><span>Medical Expense</span><strong>{medicalExpense.toLocaleString()}</strong><p>LKR from accident records</p></div>
            <div className="mini-card"><span>Injury Summary</span><DonutChart data={accidentInjurySummary(data.accidents)} centerLabel="Injuries" /></div>
            <div className="mini-card"><span>Medical by Dept</span><SimpleBarChart data={medicalExpenseByDepartment(data.accidents)} /></div>
            <div className="mini-card"><span>Training Trend</span><SimpleBarChart data={trainingByMonth(data.trainings)} valueKey="hours" unit=" h" /></div>
          </aside>
        </div>
      )}

      {tab === 'accidents' && <div className="dashboard-card"><DataTable columns={accidentColumns} records={data.accidents} /></div>}
      {tab === 'training' && <div className="dashboard-card"><DataTable columns={trainingColumns} records={data.trainings} /></div>}
      {tab === 'actions' && <div className="dashboard-card"><DataTable columns={actionColumns} records={data.accidents.filter((record) => record.correctiveAction || record.preventiveAction || record.caStatus)} /></div>}
      {tab === 'rootCause' && <div className="dashboard-card"><DataTable columns={rootCauseColumns} records={data.accidents.filter((record) => record.rootCauseCategory || record.fiveWhy)} /></div>}
    </section>
  );
}
