import { useMemo, useState } from 'react';
import {
  ChartShell,
  ComboBarLineChart,
  CoverageList,
  DonutChart,
  KpiCard,
  SimpleBarChart,
  StackedBarChart,
  TrendLineChart
} from '../components/ui.jsx';
import { getRecords, sumBy } from '../services/tempDb.js';
import {
  EXCEL_CHART_COVERAGE,
  actionSummary,
  accidentInjurySummary,
  departmentAccidentSummary,
  employeeConcernSummary,
  esgLatestValue,
  esgMetricTrend,
  lostVsWorkingSummary,
  medicalExpenseByDepartment,
  medicalExpenseByMonth,
  monthlyAccidentSummary,
  nearMissUnsafeSummary,
  noiseTrend,
  rootCauseSummary,
  trainingByCategory,
  trainingByMonth
} from '../services/analytics.js';

const departmentsForCharts = [
  'Engineering - Maintenance',
  'Engineering - Mold',
  'Production',
  'QC',
  'R&T',
  'Stores - RM',
  'Stores - FG'
];

const chartTabs = ['Executive', 'Accident Charts', 'Department Charts', 'Lost Time / Medical', 'Training', 'ESG Charts', 'Coverage'];

export default function AnalyticsHub({ refreshKey, onNavigate }) {
  const [tab, setTab] = useState('Executive');
  const data = useMemo(() => {
    refreshKey;
    const accidents = getRecords('accidents') || [];
    const trainings = getRecords('trainings') || [];
    const esg = getRecords('esgMetrics') || [];
    return { accidents, trainings, esg };
  }, [refreshKey]);

  const actions = actionSummary(data.accidents);
  const highRisk = data.accidents.filter((item) => ['High', 'Critical'].includes(item.riskLevel)).length;
  const rootCauses = rootCauseSummary(data.accidents);
  const deptSummary = departmentAccidentSummary(data.accidents);
  const monthlyAll = monthlyAccidentSummary(data.accidents);
  const lostWorking = lostVsWorkingSummary(data.accidents);
  const trainingMonthly = trainingByMonth(data.trainings);
  const trainingCategory = trainingByCategory(data.trainings);
  const latestGhg = esgLatestValue(data.esg, 'GHG Emission');
  const latestWaste = esgLatestValue(data.esg, 'Waste Recycling');
  const latestNoiseDay = esgLatestValue(data.esg, 'Noise Level - Day');
  const latestNoiseNight = esgLatestValue(data.esg, 'Noise Level - Night');
  const latestFatalities = esgLatestValue(data.esg, 'Total Fatalities');
  const latestRecordable = esgLatestValue(data.esg, 'Total Recordable Cases');

  const cards = (
    <div className="kpi-grid four">
      <KpiCard label="Accidents" value={data.accidents.length} note="Total incident records" tone="blue" />
      <KpiCard label="High / Critical Risk" value={highRisk} note="Needs priority review" tone="danger" />
      <KpiCard label="Training Hours" value={sumBy(data.trainings, 'trainingHours').toFixed(1)} note="Total session hours" tone="success" />
      <KpiCard label="Open Actions" value={actions.open} note="CAPA follow-up" tone="warning" />
    </div>
  );

  return (
    <section className="page-shell">
      <div className="premium-hero">
        <div>
          <p className="eyebrow">Dashboard / Analytics Hub</p>
          <h1>Full HSE Chart Dashboard</h1>
          <p>All chart types from your Accident Summary and ESG Metrics Excel files are now represented in the app. Charts auto-generate from Accident Entry, Training Entry and ESG Metrics Entry records.</p>
        </div>
        <div className="hero-mini-grid">
          <div className="hero-mini"><span>Excel chart coverage</span><strong>{EXCEL_CHART_COVERAGE.length}</strong></div>
          <div className="hero-mini"><span>Open CAPA</span><strong>{actions.open}</strong></div>
          <div className="hero-mini"><span>Training</span><strong>{data.trainings.length}</strong></div>
          <div className="hero-mini"><span>ESG metrics</span><strong>{data.esg.length}</strong></div>
        </div>
      </div>

      {cards}

      <div className="chart-switcher">
        {chartTabs.map((item) => <button key={item} className={tab === item ? 'active' : ''} onClick={() => setTab(item)}>{item}</button>)}
      </div>

      {tab === 'Executive' && (
        <div className="chart-grid">
          <ChartShell title="Number of Accidents" subtitle="Excel Accidents sheet equivalent: First Aid, Medical and Reportable injuries." actionLabel="View Records" onAction={() => onNavigate('accident-records')}>
            <DonutChart data={accidentInjurySummary(data.accidents)} centerLabel="Records" />
          </ChartShell>
          <ChartShell title="Department-wise accident summary" subtitle="First Aid, Medical and Reportable injury split by department." actionLabel="View Accidents" onAction={() => onNavigate('accident-records')}>
            <StackedBarChart data={deptSummary} keys={['firstAid', 'medical', 'reportable']} />
          </ChartShell>
          <ChartShell title="Root Cause Distribution" subtitle="Root cause analysis generated from Accident Entry root cause fields." actionLabel="View RCA" onAction={() => onNavigate('accident-records')}>
            <DonutChart data={rootCauses} centerLabel="Causes" />
          </ChartShell>
          <ChartShell title="Training by Category" subtitle="Training hours grouped by training category." actionLabel="View Training" onAction={() => onNavigate('training-records')}>
            <SimpleBarChart data={trainingCategory} valueKey="hours" unit=" h" />
          </ChartShell>
        </div>
      )}

      {tab === 'Accident Charts' && (
        <div className="chart-grid">
          <ChartShell title="Number of Accidents" subtitle="First Aid, Medical and Reportable injury count." actionLabel="View Data" onAction={() => onNavigate('accident-records')}>
            <SimpleBarChart data={accidentInjurySummary(data.accidents)} />
          </ChartShell>
          <ChartShell title="Accident Root Causes Analysis" subtitle="Same logic as Excel Root causes sheet, but generated from saved accident records." actionLabel="Open RCA Data" onAction={() => onNavigate('accident-records')}>
            <DonutChart data={rootCauses} centerLabel="Total" />
          </ChartShell>
          <ChartShell title="Reported Near Misses / Unsafe Conditions" subtitle="Monthly near miss and unsafe-condition records with completed vs pending action status." actionLabel="View Records" onAction={() => onNavigate('accident-records')}>
            <StackedBarChart data={nearMissUnsafeSummary(data.accidents)} keys={['hseTeam', 'shopFloor', 'completed', 'pending']} />
          </ChartShell>
          <ChartShell title="Monthly Accident Trend" subtitle="All accident records by month, with lost hours trend." actionLabel="View Records" onAction={() => onNavigate('accident-records')}>
            <ComboBarLineChart data={monthlyAll} barKey="total" lineKey="lostHours" />
          </ChartShell>
        </div>
      )}

      {tab === 'Department Charts' && (
        <div className="chart-grid">
          {departmentsForCharts.map((department) => (
            <ChartShell key={department} title={`Accident Summary 2026 - ${department}`} subtitle="Monthly department-wise accident chart from Accident Entry records." actionLabel="View Records" onAction={() => onNavigate('accident-records')}>
              <StackedBarChart data={monthlyAccidentSummary(data.accidents, department)} keys={['firstAid', 'medical', 'reportable']} />
            </ChartShell>
          ))}
        </div>
      )}

      {tab === 'Lost Time / Medical' && (
        <div className="chart-grid">
          <ChartShell title="Total Lost Time %" subtitle="Lost hours as a percentage of configured monthly working hours." actionLabel="View Accidents" onAction={() => onNavigate('accident-records')}>
            <TrendLineChart data={lostWorking} valueKey="lostPercent" unit="%" />
          </ChartShell>
          <ChartShell title="Lost Hours vs Working Hours Analysis" subtitle="Monthly working hours versus accident lost hours." actionLabel="View Accidents" onAction={() => onNavigate('accident-records')}>
            <ComboBarLineChart data={lostWorking} barKey="workingHours" lineKey="lostHours" />
          </ChartShell>
          <ChartShell title="Summary of Medical Expenditures for Accidents" subtitle="Monthly medical expenses captured in Accident Entry." actionLabel="View Accidents" onAction={() => onNavigate('accident-records')}>
            <SimpleBarChart data={medicalExpenseByMonth(data.accidents)} valueKey="amount" unit=" LKR" />
          </ChartShell>
          <ChartShell title="Department-wise Medical Expenditure" subtitle="Medical expense amount split by department." actionLabel="View Accidents" onAction={() => onNavigate('accident-records')}>
            <DonutChart data={medicalExpenseByDepartment(data.accidents)} centerLabel="LKR" />
          </ChartShell>
        </div>
      )}

      {tab === 'Training' && (
        <div className="chart-grid">
          <ChartShell title="Training Hours Trend" subtitle="Monthly training hours generated from Training Entry." actionLabel="View Training" onAction={() => onNavigate('training-records')}>
            <TrendLineChart data={trainingMonthly} valueKey="hours" secondKey="participants" />
          </ChartShell>
          <ChartShell title="Training Sessions by Category" subtitle="Category summary from the Training data entry page." actionLabel="View Training" onAction={() => onNavigate('training-records')}>
            <SimpleBarChart data={trainingCategory} valueKey="sessions" />
          </ChartShell>
        </div>
      )}

      {tab === 'ESG Charts' && (
        <div className="chart-grid">
          <ChartShell title="Reduction of GHG Emission" subtitle="ESG Matrics chart equivalent: GHG Emission against target." actionLabel="View ESG" onAction={() => onNavigate('esg-records')} footer={latestGhg ? `Latest: ${latestGhg.value} ${latestGhg.unit || ''}` : ''}>
            <TrendLineChart data={esgMetricTrend(data.esg, 'GHG Emission')} valueKey="value" secondKey="target" />
          </ChartShell>
          <ChartShell title="Scrapped Flash Waste Reduction" subtitle="Target-based trend for scrapped flash waste percentage." actionLabel="View ESG" onAction={() => onNavigate('esg-records')}>
            <TrendLineChart data={esgMetricTrend(data.esg, 'Scrapped Flash Waste Reduction')} valueKey="value" secondKey="target" unit="%" />
          </ChartShell>
          <ChartShell title="Waste Recycling 90%" subtitle="Waste recycling performance compared with the 90% target." actionLabel="View ESG" onAction={() => onNavigate('esg-records')} footer={latestWaste ? `Latest: ${latestWaste.value}${latestWaste.unit || '%'}` : ''}>
            <TrendLineChart data={esgMetricTrend(data.esg, 'Waste Recycling')} valueKey="value" secondKey="target" unit="%" />
          </ChartShell>
          <ChartShell title="Noise Levels Analysis - Point A" subtitle="Day and night noise level trend versus standard limits." actionLabel="View ESG" onAction={() => onNavigate('esg-records')} footer={latestNoiseDay || latestNoiseNight ? `Latest: Day ${latestNoiseDay?.value || '-'} dB / Night ${latestNoiseNight?.value || '-'} dB` : ''}>
            <TrendLineChart data={noiseTrend(data.esg)} valueKey="day" secondKey="night" unit=" dB" />
          </ChartShell>
          <ChartShell title="TF - Total Fatalities" subtitle="Annual total fatalities chart from ESG Metrics Entry." actionLabel="View ESG" onAction={() => onNavigate('esg-records')} footer={latestFatalities ? `Latest: ${latestFatalities.value}` : ''}>
            <SimpleBarChart data={esgMetricTrend(data.esg, 'Total Fatalities')} />
          </ChartShell>
          <ChartShell title="TRC - Total Recordable Cases" subtitle="Annual total recordable cases chart from ESG Metrics Entry." actionLabel="View ESG" onAction={() => onNavigate('esg-records')} footer={latestRecordable ? `Latest: ${latestRecordable.value}` : ''}>
            <SimpleBarChart data={esgMetricTrend(data.esg, 'Total Recordable Cases')} />
          </ChartShell>
          <ChartShell title="Employee Concern Categories" subtitle="Employee concern / improvement category split from ESG records." actionLabel="View ESG" onAction={() => onNavigate('esg-records')}>
            <DonutChart data={employeeConcernSummary(data.esg)} centerLabel="Concerns" />
          </ChartShell>
        </div>
      )}

      {tab === 'Coverage' && (
        <div className="dashboard-layout-premium">
          <div className="dashboard-card">
            <div className="chart-title">
              <div>
                <h3>Excel Chart Coverage Map</h3>
                <p>These are the Excel charts now mapped into app dashboards. Duplicate Excel charts are covered once as reusable chart templates.</p>
              </div>
            </div>
            <CoverageList items={EXCEL_CHART_COVERAGE} onNavigate={onNavigate} />
          </div>
          <aside className="dashboard-side-stack">
            <div className="mini-card emphasis"><span>Chart pages</span><strong>{chartTabs.length}</strong><p>Switch chart groups from the buttons above.</p></div>
            <div className="mini-card"><span>Manual chart entry</span><strong>No</strong><p>Summary charts auto-calculate from data entry pages.</p></div>
          </aside>
        </div>
      )}
    </section>
  );
}
