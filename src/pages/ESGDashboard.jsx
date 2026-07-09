import { useMemo, useState } from 'react';
import { ChartShell, DataTable, DonutChart, KpiCard, SimpleBarChart, StatusBadge, TrendLineChart } from '../components/ui.jsx';
import { getRecords } from '../services/tempDb.js';
import { employeeConcernSummary, esgLatestValue, esgMetricTrend, noiseTrend } from '../services/analytics.js';

const columns = [
  { key: 'metricId', label: 'Metric ID' },
  { key: 'metricCategory', label: 'Category' },
  { key: 'metricName', label: 'Metric' },
  { key: 'period', label: 'Period', render: (r) => `${r.period || '-'} ${r.year || ''}` },
  { key: 'value', label: 'Value', render: (r) => `${r.value || '-'} ${r.unit || ''}` },
  { key: 'targetValue', label: 'Target' },
  { key: 'standardValue', label: 'Standard' },
  { key: 'targetStatus', label: 'Status', render: (r) => <StatusBadge value={r.targetStatus} /> },
  { key: 'owner', label: 'Owner' }
];

export default function ESGDashboard({ refreshKey }) {
  const [tab, setTab] = useState('charts');
  const records = useMemo(() => {
    refreshKey;
    return getRecords('esgMetrics') || [];
  }, [refreshKey]);

  const filtered = tab === 'table-all' ? records : records.filter((record) => record.metricCategory === tab);
  const aboveTarget = records.filter((record) => record.targetStatus === 'Above Target').length;
  const latestGhg = esgLatestValue(records, 'GHG Emission');
  const latestWaste = esgLatestValue(records, 'Waste Recycling');
  const latestFatalities = esgLatestValue(records, 'Total Fatalities');
  const latestRecordable = esgLatestValue(records, 'Total Recordable Cases');

  return (
    <section className="page-shell">
      <div className="page-title-row">
        <div>
          <p className="eyebrow">Dashboard / ESG</p>
          <h1>ESG Dashboard</h1>
          <p>ESG chart dashboard matching the uploaded ESG Metrics Excel chart set.</p>
        </div>
      </div>

      <div className="kpi-grid four">
        <KpiCard label="ESG Records" value={records.length} note="Total saved metrics" tone="blue" />
        <KpiCard label="GHG Latest" value={latestGhg ? latestGhg.value : '-'} note={latestGhg?.unit || 'CO2e / tyre MT'} tone="success" />
        <KpiCard label="Waste Recycling" value={latestWaste ? `${latestWaste.value}%` : '-'} note="Target 90%" tone="success" />
        <KpiCard label="Above Target" value={aboveTarget} note="Needs review" tone="warning" />
      </div>

      <div className="chart-switcher">
        {[
          ['charts', 'ESG Charts'],
          ['table-all', 'All Records'],
          ['Environmental', 'Environmental'],
          ['Social', 'Social'],
          ['Governance', 'Governance'],
          ['Safety', 'Safety']
        ].map(([id, label]) => <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>{label}</button>)}
      </div>

      {tab === 'charts' ? (
        <div className="dashboard-layout-premium">
          <div className="dashboard-main-stack">
            <div className="chart-grid">
              <ChartShell title="Reduction of GHG Emission" subtitle="GHG Emission metric compared with target.">
                <TrendLineChart data={esgMetricTrend(records, 'GHG Emission')} valueKey="value" secondKey="target" />
              </ChartShell>
              <ChartShell title="Scrapped Flash Waste Reduction" subtitle="Scrapped flash waste reduction to target percentage.">
                <TrendLineChart data={esgMetricTrend(records, 'Scrapped Flash Waste Reduction')} valueKey="value" secondKey="target" unit="%" />
              </ChartShell>
              <ChartShell title="Waste Recycling 90%" subtitle="Waste recycling performance against the 90% target.">
                <TrendLineChart data={esgMetricTrend(records, 'Waste Recycling')} valueKey="value" secondKey="target" unit="%" />
              </ChartShell>
              <ChartShell title="Noise Levels Analysis - Point A" subtitle="Day and night noise levels from ESG Metrics Entry.">
                <TrendLineChart data={noiseTrend(records)} valueKey="day" secondKey="night" unit=" dB" />
              </ChartShell>
              <ChartShell title="TF - Total Fatalities" subtitle="Annual total fatalities.">
                <SimpleBarChart data={esgMetricTrend(records, 'Total Fatalities')} />
              </ChartShell>
              <ChartShell title="TRC - Total Recordable Cases" subtitle="Annual total recordable cases.">
                <SimpleBarChart data={esgMetricTrend(records, 'Total Recordable Cases')} />
              </ChartShell>
              <ChartShell title="Employee Concern Categories" subtitle="Employee concerns / improvement categories.">
                <DonutChart data={employeeConcernSummary(records)} centerLabel="Concerns" />
              </ChartShell>
            </div>
          </div>
          <aside className="dashboard-side-stack">
            <div className="mini-card emphasis"><span>Fatalities</span><strong>{latestFatalities ? latestFatalities.value : '-'}</strong><p>Total fatalities latest value</p></div>
            <div className="mini-card"><span>Recordable Cases</span><strong>{latestRecordable ? latestRecordable.value : '-'}</strong><p>Total recordable cases latest value</p></div>
            <div className="mini-card"><span>Environmental Records</span><strong>{records.filter((r) => r.metricCategory === 'Environmental').length}</strong><p>GHG, waste, noise and resource metrics</p></div>
            <div className="mini-card"><span>Safety Records</span><strong>{records.filter((r) => r.metricCategory === 'Safety').length}</strong><p>Fatality, recordable case and LTIFR metrics</p></div>
          </aside>
        </div>
      ) : (
        <div className="dashboard-card">
          <DataTable columns={columns} records={filtered} />
        </div>
      )}
    </section>
  );
}
