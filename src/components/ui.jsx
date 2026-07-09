export function Field({ label, children, span = 1, required = false, hint }) {
  return (
    <label className={`field span-${span}`}>
      <span>{label}{required && <b className="required"> *</b>}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function Section({ title, note, children }) {
  return (
    <div className="form-section">
      <div className="section-heading">
        <h3>{title}</h3>
        {note && <p>{note}</p>}
      </div>
      <div className="form-grid">{children}</div>
    </div>
  );
}

export function KpiCard({ label, value, note, tone = 'default' }) {
  return (
    <div className={`kpi-card tone-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      {note && <p>{note}</p>}
    </div>
  );
}

export function StatusBadge({ value }) {
  const key = String(value || 'neutral').toLowerCase().replaceAll(' ', '-').replaceAll('/', '-');
  return <em className={`status-badge badge-${key}`}>{value || 'N/A'}</em>;
}

export function EmptyState({ title = 'No records', text = 'No data saved yet.' }) {
  return (
    <div className="empty-state">
      <div>▦</div>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}

export function ValidationPanel({ errors }) {
  if (!errors?.length) return null;
  return (
    <div className="validation-panel">
      <strong>Required items missing</strong>
      <ul>
        {errors.map((error) => <li key={error}>{error}</li>)}
      </ul>
    </div>
  );
}

export function BarList({ data, emptyLabel = 'No data available' }) {
  const entries = Object.entries(data || {}).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const max = Math.max(...entries.map(([, value]) => Number(value)), 1);
  if (!entries.length) return <p className="empty-text">{emptyLabel}</p>;
  return (
    <div className="bar-list">
      {entries.map(([label, value]) => (
        <div className="bar-row" key={label}>
          <div className="bar-label"><span>{label}</span><b>{value}</b></div>
          <div className="bar-track"><div style={{ width: `${(value / max) * 100}%` }} /></div>
        </div>
      ))}
    </div>
  );
}

export function DataTable({ columns, records, onDelete, onLoad, maxRows = 50 }) {
  const shown = records.slice(0, maxRows);
  if (!shown.length) return <EmptyState text="Save records from Data Entry pages to show them here." />;
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((column) => <th key={column.key}>{column.label}</th>)}
            {(onDelete || onLoad) && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {shown.map((record) => (
            <tr key={record.id}>
              {columns.map((column) => (
                <td key={column.key}>{column.render ? column.render(record) : (record[column.key] || '-')}</td>
              ))}
              {(onDelete || onLoad) && (
                <td className="table-actions">
                  {onLoad && <button className="tiny-btn" onClick={() => onLoad(record)}>Load</button>}
                  {onDelete && <button className="tiny-btn danger" onClick={() => onDelete(record)}>Delete</button>}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const numeric = (value) => {
  const parsed = Number(value || 0);
  return Number.isFinite(parsed) ? parsed : 0;
};

const compact = (value, decimals = 0) => {
  const n = numeric(value);
  if (Math.abs(n) >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (Math.abs(n) >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return decimals ? n.toFixed(decimals) : String(Math.round(n * 100) / 100);
};

export function ChartShell({ title, subtitle, actionLabel, onAction, children, footer }) {
  return (
    <div className="chart-card pro-chart-card">
      <div className="chart-title">
        <div>
          <h3>{title}</h3>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {actionLabel && <button className="tiny-btn" onClick={onAction}>{actionLabel}</button>}
      </div>
      {children}
      {footer && <p className="chart-footer">{footer}</p>}
    </div>
  );
}

export function SimpleBarChart({ data, valueKey = 'value', labelKey = 'label', unit = '', emptyLabel = 'No data available' }) {
  const rows = (data || []).filter((row) => numeric(row[valueKey]) !== 0).slice(0, 12);
  const max = Math.max(...rows.map((row) => numeric(row[valueKey])), 1);
  if (!rows.length) return <p className="empty-text chart-empty">{emptyLabel}</p>;
  return (
    <div className="simple-bars">
      {rows.map((row) => (
        <div className="simple-bar-row" key={`${row[labelKey]}-${row[valueKey]}`}>
          <span>{row[labelKey]}</span>
          <div className="simple-bar-track"><div style={{ width: `${(numeric(row[valueKey]) / max) * 100}%` }} /></div>
          <b>{compact(row[valueKey])}{unit}</b>
        </div>
      ))}
    </div>
  );
}

export function StackedBarChart({ data, keys = [], labelKey = 'label', emptyLabel = 'No data available' }) {
  const rows = (data || []).filter((row) => keys.some((key) => numeric(row[key]) !== 0)).slice(0, 12);
  const totals = rows.map((row) => keys.reduce((sum, key) => sum + numeric(row[key]), 0));
  const max = Math.max(...totals, 1);
  if (!rows.length) return <p className="empty-text chart-empty">{emptyLabel}</p>;
  return (
    <div className="stacked-chart">
      <div className="legend-row">
        {keys.map((key) => <span key={key}><i className={`legend-dot dot-${key}`} />{key}</span>)}
      </div>
      {rows.map((row, index) => {
        const total = totals[index] || 1;
        return (
          <div className="stacked-row" key={row[labelKey]}>
            <span>{row[labelKey]}</span>
            <div className="stacked-track" style={{ maxWidth: `${Math.max((total / max) * 100, 8)}%` }}>
              {keys.map((key) => numeric(row[key]) > 0 && (
                <div key={key} className={`stack-segment stack-${key}`} style={{ width: `${(numeric(row[key]) / total) * 100}%` }} title={`${key}: ${row[key]}`} />
              ))}
            </div>
            <b>{compact(total)}</b>
          </div>
        );
      })}
    </div>
  );
}

export function DonutChart({ data, valueKey = 'value', labelKey = 'label', centerLabel = 'Total', emptyLabel = 'No data available' }) {
  const rows = (data || []).filter((row) => numeric(row[valueKey]) > 0).slice(0, 6);
  const total = rows.reduce((sum, row) => sum + numeric(row[valueKey]), 0);
  if (!rows.length || total <= 0) return <p className="empty-text chart-empty">{emptyLabel}</p>;
  let cumulative = 0;
  const stops = rows.map((row, index) => {
    const start = (cumulative / total) * 100;
    cumulative += numeric(row[valueKey]);
    const end = (cumulative / total) * 100;
    return `var(--chart-${(index % 6) + 1}) ${start}% ${end}%`;
  }).join(', ');
  return (
    <div className="donut-layout">
      <div className="donut" style={{ background: `conic-gradient(${stops})` }}>
        <div><strong>{compact(total)}</strong><span>{centerLabel}</span></div>
      </div>
      <div className="donut-legend">
        {rows.map((row, index) => (
          <div key={row[labelKey]}><i style={{ background: `var(--chart-${(index % 6) + 1})` }} /><span>{row[labelKey]}</span><b>{compact(row[valueKey])}</b></div>
        ))}
      </div>
    </div>
  );
}

export function TrendLineChart({ data, valueKey = 'value', secondKey, labelKey = 'label', unit = '', emptyLabel = 'No data available' }) {
  const rows = (data || []).filter((row) => numeric(row[valueKey]) !== 0 || (secondKey && numeric(row[secondKey]) !== 0));
  const chartRows = rows.length ? rows : [];
  if (!chartRows.length) return <p className="empty-text chart-empty">{emptyLabel}</p>;
  const width = 580;
  const height = 210;
  const pad = 28;
  const values = chartRows.flatMap((row) => [numeric(row[valueKey]), secondKey ? numeric(row[secondKey]) : null]).filter((v) => v !== null);
  const max = Math.max(...values, 1);
  const x = (index) => pad + (index * (width - pad * 2)) / Math.max(chartRows.length - 1, 1);
  const y = (value) => height - pad - (numeric(value) / max) * (height - pad * 2);
  const points = (key) => chartRows.map((row, index) => `${x(index)},${y(row[key])}`).join(' ');
  return (
    <div className="svg-chart-wrap">
      <svg viewBox={`0 0 ${width} ${height}`} role="img">
        <line x1={pad} y1={height - pad} x2={width - pad} y2={height - pad} className="axis-line" />
        <line x1={pad} y1={pad} x2={pad} y2={height - pad} className="axis-line" />
        {[0.25, 0.5, 0.75].map((tick) => <line key={tick} x1={pad} y1={height - pad - tick * (height - pad * 2)} x2={width - pad} y2={height - pad - tick * (height - pad * 2)} className="grid-line" />)}
        <polyline points={points(valueKey)} className="trend-line primary" />
        {secondKey && <polyline points={points(secondKey)} className="trend-line secondary" />}
        {chartRows.map((row, index) => <circle key={`${row[labelKey]}-${index}`} cx={x(index)} cy={y(row[valueKey])} r="4" className="trend-dot primary" />)}
        {secondKey && chartRows.map((row, index) => <circle key={`${row[labelKey]}-${secondKey}-${index}`} cx={x(index)} cy={y(row[secondKey])} r="4" className="trend-dot secondary" />)}
      </svg>
      <div className="x-labels">{chartRows.map((row) => <span key={row[labelKey]}>{row[labelKey]}</span>)}</div>
      <div className="chart-value-strip">
        <span><i className="legend-dot primary" />{valueKey}: {compact(chartRows[chartRows.length - 1]?.[valueKey])}{unit}</span>
        {secondKey && <span><i className="legend-dot secondary" />{secondKey}: {compact(chartRows[chartRows.length - 1]?.[secondKey])}{unit}</span>}
      </div>
    </div>
  );
}

export function ComboBarLineChart({ data, barKey = 'total', lineKey = 'lostHours', labelKey = 'label', emptyLabel = 'No data available' }) {
  const rows = (data || []).filter((row) => numeric(row[barKey]) !== 0 || numeric(row[lineKey]) !== 0);
  if (!rows.length) return <p className="empty-text chart-empty">{emptyLabel}</p>;
  const width = 580;
  const height = 220;
  const pad = 30;
  const max = Math.max(...rows.map((row) => Math.max(numeric(row[barKey]), numeric(row[lineKey]))), 1);
  const barWidth = Math.max(12, (width - pad * 2) / rows.length - 10);
  const x = (index) => pad + (index * (width - pad * 2)) / Math.max(rows.length, 1) + 5;
  const y = (value) => height - pad - (numeric(value) / max) * (height - pad * 2);
  const points = rows.map((row, index) => `${x(index) + barWidth / 2},${y(row[lineKey])}`).join(' ');
  return (
    <div className="svg-chart-wrap combo">
      <svg viewBox={`0 0 ${width} ${height}`} role="img">
        {[0.25, 0.5, 0.75].map((tick) => <line key={tick} x1={pad} y1={height - pad - tick * (height - pad * 2)} x2={width - pad} y2={height - pad - tick * (height - pad * 2)} className="grid-line" />)}
        {rows.map((row, index) => (
          <rect key={row[labelKey]} x={x(index)} y={y(row[barKey])} width={barWidth} height={height - pad - y(row[barKey])} rx="5" className="combo-bar" />
        ))}
        <polyline points={points} className="trend-line secondary" />
        {rows.map((row, index) => <circle key={`${row[labelKey]}-${index}`} cx={x(index) + barWidth / 2} cy={y(row[lineKey])} r="4" className="trend-dot secondary" />)}
        <line x1={pad} y1={height - pad} x2={width - pad} y2={height - pad} className="axis-line" />
      </svg>
      <div className="x-labels">{rows.map((row) => <span key={row[labelKey]}>{row[labelKey]}</span>)}</div>
      <div className="chart-value-strip"><span><i className="legend-dot dot-total" />{barKey}</span><span><i className="legend-dot secondary" />{lineKey}</span></div>
    </div>
  );
}

export function CoverageList({ items, onNavigate }) {
  return (
    <div className="coverage-list">
      {items.map((item) => (
        <div className="coverage-row" key={`${item.group}-${item.title}`}>
          <div>
            <b>{item.title}</b>
            <span>{item.source} → {item.appSource}</span>
          </div>
          <em>{item.group}</em>
          {onNavigate && <button className="tiny-btn" onClick={() => onNavigate(item.target)}>Open</button>}
        </div>
      ))}
    </div>
  );
}
