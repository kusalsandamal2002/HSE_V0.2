import React, { useEffect, useMemo, useState } from "react";

const LOGO = "/assets/laugfs-rubber-logo.webp";
const DB_KEY = "hse_v0_2_temp_database";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const PALETTE = ["#21d4d0", "#5d8cff", "#f6bd2b", "#a970ff", "#ff8c32", "#8cec5f", "#ff4b5f"];

const TooltipContext = React.createContext(null);

function hoverTip(title, rows = [], note = "") {
  return {
    title: text(title),
    rows: rows
      .filter((row) => row && row.length >= 2)
      .map(([label, value]) => ({ label: text(label), value: text(value) })),
    note: text(note),
  };
}

function TooltipProvider({ children }) {
  const [tip, setTip] = useState(null);
  const showTip = (event, payload) => {
    if (!payload) return;
    setTip({ ...payload, x: event.clientX + 18, y: event.clientY + 18 });
  };
  const moveTip = (event) => {
    setTip((current) => current ? { ...current, x: event.clientX + 18, y: event.clientY + 18 } : current);
  };
  const hideTip = () => setTip(null);
  const left = Math.max(10, Math.min(tip?.x || 0, (typeof window !== "undefined" ? window.innerWidth : 1366) - 345));
  const top = Math.max(10, Math.min(tip?.y || 0, (typeof window !== "undefined" ? window.innerHeight : 768) - 220));

  return (
    <TooltipContext.Provider value={{ showTip, moveTip, hideTip }}>
      {children}
      {tip && (
        <div
          style={{
            position: "fixed",
            left,
            top,
            zIndex: 999999,
            width: 320,
            pointerEvents: "none",
            color: "#f8fbff",
            background: "linear-gradient(180deg,rgba(8,24,40,.98),rgba(3,10,20,.98))",
            border: "1px solid rgba(33,212,208,.45)",
            borderRadius: 14,
            boxShadow: "0 20px 50px rgba(0,0,0,.48), 0 0 0 1px rgba(255,255,255,.04) inset",
            padding: 12,
            fontFamily: "Inter, Segoe UI, Arial, sans-serif",
          }}
        >
          <div style={{ color: "#21d4d0", fontSize: 12, fontWeight: 950, textTransform: "uppercase", letterSpacing: ".04em", marginBottom: 8 }}>{tip.title}</div>
          <div style={{ display: "grid", gap: 5 }}>
            {tip.rows.map((row, index) => (
              <div key={`${row.label}-${index}`} style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 12, alignItems: "baseline", fontSize: 11 }}>
                <span style={{ color: "#9fb3c8", overflow: "hidden", textOverflow: "ellipsis" }}>{row.label}</span>
                <strong style={{ color: "#ffffff", textAlign: "right", maxWidth: 170, overflow: "hidden", textOverflow: "ellipsis" }}>{row.value}</strong>
              </div>
            ))}
          </div>
          {tip.note && <div style={{ marginTop: 9, paddingTop: 8, borderTop: "1px solid rgba(148,163,184,.18)", color: "#b8c7d9", fontSize: 10, lineHeight: 1.35 }}>{tip.note}</div>}
        </div>
      )}
    </TooltipContext.Provider>
  );
}

function useHoverTip() {
  return React.useContext(TooltipContext) || { showTip: () => {}, moveTip: () => {}, hideTip: () => {} };
}

function TipTarget({ tip, style, className, children }) {
  const { showTip, moveTip, hideTip } = useHoverTip();
  return (
    <div
      className={className}
      style={style}
      onMouseEnter={(event) => showTip(event, tip)}
      onMouseMove={moveTip}
      onMouseLeave={hideTip}
    >
      {children}
    </div>
  );
}


function num(value) {
  if (value == null || value === "") return 0;
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  const cleaned = String(value).replace(/,/g, "").replace(/[^0-9.-]/g, "");
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

function safeArray(value) {
  return Array.isArray(value) ? value : [];
}

function readLocalDb() {
  if (typeof localStorage === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(DB_KEY) || "{}");
  } catch {
    return {};
  }
}

function getTable(db, name) {
  if (Array.isArray(db?.[name])) return db[name];
  const localDb = readLocalDb();
  return Array.isArray(localDb?.[name]) ? localDb[name] : [];
}

function text(value) {
  if (value == null) return "";
  if (typeof value === "object") return String(value.name || value.label || value.title || value.value || "");
  return String(value);
}

function pick(row, keys, fallback = "") {
  for (const key of keys) {
    const value = row?.[key];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return fallback;
}

function joined(row, keys) {
  return keys.map((key) => text(row?.[key]).toLowerCase()).join(" ");
}

function hasAny(row, keys, terms) {
  const source = joined(row, keys);
  return terms.some((term) => source.includes(term));
}

function sumBy(rows, keys) {
  return safeArray(rows).reduce((total, row) => {
    for (const key of keys) {
      if (row?.[key] !== undefined && row?.[key] !== null && row?.[key] !== "") return total + num(row[key]);
    }
    return total;
  }, 0);
}

function groupCount(rows, keys, fallback = "Unknown") {
  const map = new Map();
  safeArray(rows).forEach((row) => {
    const label = text(pick(row, keys, fallback)).trim() || fallback;
    map.set(label, (map.get(label) || 0) + 1);
  });
  return Array.from(map, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

function groupSum(rows, groupKeys, valueKeys, fallback = "Unknown") {
  const map = new Map();
  safeArray(rows).forEach((row) => {
    const label = text(pick(row, groupKeys, fallback)).trim() || fallback;
    let value = 0;
    for (const key of valueKeys) {
      if (row?.[key] !== undefined && row?.[key] !== null && row?.[key] !== "") {
        value = num(row[key]);
        break;
      }
    }
    map.set(label, (map.get(label) || 0) + value);
  });
  return Array.from(map, ([name, value]) => ({ name, value })).filter((x) => num(x.value) > 0).sort((a, b) => b.value - a.value);
}

function monthIndex(row, dateKeys = []) {
  const mValue = pick(row, ["month", "periodMonth"], "");
  if (mValue !== "") {
    const asNum = Number(mValue);
    if (asNum >= 1 && asNum <= 12) return asNum - 1;
    const byName = MONTHS.findIndex((name) => name.toLowerCase() === String(mValue).slice(0, 3).toLowerCase());
    if (byName >= 0) return byName;
  }
  const monthName = text(pick(row, ["monthName", "period"], ""));
  if (monthName) {
    const byName = MONTHS.findIndex((name) => name.toLowerCase() === monthName.slice(0, 3).toLowerCase());
    if (byName >= 0) return byName;
  }
  const dateValue = pick(row, dateKeys, "");
  const date = dateValue ? new Date(dateValue) : null;
  return date && !Number.isNaN(date.getTime()) ? date.getMonth() : -1;
}

function monthTrend(rows, dateKeys, valueKeys = null) {
  const data = MONTHS.map((name) => ({ name, value: 0 }));
  safeArray(rows).forEach((row) => {
    const index = monthIndex(row, dateKeys);
    if (index < 0 || index > 11) return;
    data[index].value += valueKeys ? sumBy([row], valueKeys) : 1;
  });
  return data;
}

function latestRows(rows, count = 4) {
  return [...safeArray(rows)].sort((a, b) => {
    const da = new Date(pick(a, ["incidentDate", "date", "createdAt"], "1970-01-01")).getTime();
    const db = new Date(pick(b, ["incidentDate", "date", "createdAt"], "1970-01-01")).getTime();
    return db - da;
  }).slice(0, count);
}

function one(value) {
  return num(value).toFixed(1);
}

function two(value) {
  return num(value).toFixed(2);
}

function compact(value) {
  const v = num(value);
  if (Math.abs(v) >= 1000000) return `${(v / 1000000).toFixed(1).replace(".0", "")}M`;
  if (Math.abs(v) >= 1000) return `${(v / 1000).toFixed(1).replace(".0", "")}K`;
  return String(Math.round(v));
}

function money(value) {
  return `LKR ${Math.round(num(value)).toLocaleString()}`;
}

function shortMoney(value) {
  return `LKR ${compact(value)}`;
}

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function isFirstAid(row) {
  return hasAny(row, ["accidentType", "treatmentLevel", "treatmentType", "incidentType", "classification"], ["first aid", "first-aid", "firstaid"]);
}

function isMedical(row) {
  const source = joined(row, ["accidentType", "treatmentLevel", "treatmentType", "incidentType", "classification"]);
  return source.includes("medical") || source.includes("mtc");
}

function isRecordable(row) {
  const source = joined(row, ["recordability", "classification", "accidentType", "incidentType"]);
  if (source.includes("non-recordable") || source.includes("non recordable") || source.includes("not recordable")) return false;
  return source.includes("recordable") || source.includes("reportable");
}

function riskLevel(score) {
  if (score >= 12) return { label: "High", color: "#ff4b5f" };
  if (score >= 6) return { label: "Medium", color: "#f6bd2b" };
  return { label: "Controlled", color: "#21d4d0" };
}

const S = {
  page: {
    width: "100%",
    height: "100vh",
    maxHeight: "100vh",
    overflow: "hidden",
    boxSizing: "border-box",
    padding: 8,
    background: "radial-gradient(circle at 16% -8%, rgba(33,212,208,.17), transparent 30%), linear-gradient(135deg,#03101c 0%,#071827 44%,#05101b 100%)",
    color: "#f8fbff",
    fontFamily: "Inter, Segoe UI, Arial, sans-serif",
    display: "grid",
    gridTemplateRows: "64px 72px minmax(0, 1fr) 46px",
    gap: 8,
  },
  header: { display: "grid", gridTemplateColumns: "minmax(430px, 1.5fr) 220px minmax(320px, .8fr)", gap: 8, minHeight: 0 },
  glass: { background: "linear-gradient(180deg,rgba(14,35,56,.96),rgba(6,18,31,.98))", border: "1px solid rgba(33,212,208,.28)", borderRadius: 14, boxShadow: "0 18px 40px rgba(0,0,0,.28), inset 0 1px 0 rgba(255,255,255,.06)", overflow: "hidden" },
  brand: { display: "flex", alignItems: "center", gap: 12, padding: "8px 12px" },
  logo: { width: 120, height: 46, borderRadius: 10, background: "#fff", display: "grid", placeItems: "center", flex: "0 0 auto" },
  title: { margin: 0, fontSize: "clamp(22px,2.3vw,36px)", lineHeight: .88, letterSpacing: "-.06em", fontWeight: 950, textTransform: "uppercase" },
  gold: { color: "#f6bd2b" },
  cyan: { color: "#21d4d0" },
  clock: { padding: "9px 12px", display: "grid", alignContent: "center" },
  filters: { padding: "9px 12px", display: "grid", gridTemplateColumns: "1fr 1fr 1.25fr", gap: 8, alignItems: "end" },
  input: { width: "100%", height: 30, boxSizing: "border-box", border: "1px solid rgba(148,163,184,.45)", background: "rgba(2,10,20,.55)", color: "#fff", borderRadius: 9, padding: "5px 9px", fontWeight: 900, fontSize: 13 },
  kpiGrid: { display: "grid", gridTemplateColumns: "repeat(8,minmax(0,1fr))", gap: 8, minHeight: 0 },
  bodyGrid: { display: "grid", gridTemplateColumns: "1.2fr 1.2fr 1fr 1fr", gridTemplateRows: "1fr 1fr", gap: 8, minHeight: 0 },
  footer: { display: "grid", gridTemplateColumns: "repeat(8,minmax(0,1fr))", gap: 8, minHeight: 0 },
};

function KpiCard({ label, value, sub, color = "#21d4d0", danger = false, details }) {
  const tip = hoverTip(label, details || [["Value", value], ["Context", sub]], "Move across the dashboard charts to see category, month, department and record details.");
  return (
    <TipTarget tip={tip} style={{ ...S.glass, padding: "8px 10px", position: "relative", cursor: "help" }}>
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 4, background: color }} />
      <div style={{ color: "#a9bdd4", fontSize: 9, fontWeight: 950, textTransform: "uppercase", letterSpacing: ".02em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{label}</div>
      <strong style={{ display: "block", color, fontSize: danger ? 24 : 23, lineHeight: 1.05, marginTop: 4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{value}</strong>
      <small style={{ color: "#dbe7f4", fontWeight: 850, fontSize: 10, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{sub}</small>
    </TipTarget>
  );
}

function Panel({ title, badge, children, wide = false, details }) {
  const panelTip = hoverTip(
    title,
    details || [["Panel", title], ["Action", "Hover chart bars, donut labels, rows or KPI cards for exact details"]],
    "This panel now has a full-area hover helper. Move the mouse over values, bars or labels for more details."
  );
  return (
    <TipTarget tip={panelTip} style={{ ...S.glass, padding: 12, display: "grid", gridTemplateRows: "24px minmax(0,1fr)", minHeight: 0, ...(wide ? { gridColumn: "span 2" } : {}), cursor: "help" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, minWidth: 0 }}>
        <h3 style={{ margin: 0, color: "#21d4d0", fontSize: 12, fontWeight: 950, letterSpacing: ".02em", textTransform: "uppercase", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</h3>
        {badge && <span style={{ color: "#06101c", background: badge.color || "#21d4d0", borderRadius: 999, padding: "3px 8px", fontWeight: 950, fontSize: 10, whiteSpace: "nowrap" }}>{badge.label}</span>}
      </div>
      <div style={{ minHeight: 0, overflow: "hidden" }}>{children}</div>
    </TipTarget>
  );
}

function Empty({ label = "No data", detail = "This chart has no matching records for the selected year or period." }) {
  return (
    <TipTarget tip={hoverTip(label, [["Status", "No matching data"], ["Action", "Enter records or reload seed data"]], detail)} style={{ height: "100%", display: "grid", placeItems: "center", border: "1px dashed rgba(148,163,184,.25)", borderRadius: 12, color: "#8fa6bd", fontWeight: 850, cursor: "help" }}>
      {label}
      <small style={{ display: "block", marginTop: 4, color: "#6f879e", fontSize: 9 }}>Hover: no records matched</small>
    </TipTarget>
  );
}

function BarList({ data, color = "#21d4d0", rows = 5, valueFormatter = (v) => compact(v) }) {
  const list = safeArray(data).filter((item) => num(item.value) > 0).slice(0, rows);
  if (!list.length) return <Empty />;
  const max = Math.max(...list.map((x) => num(x.value)), 1);
  const total = list.reduce((sum, item) => sum + num(item.value), 0);
  return (
    <div style={{ height: "100%", display: "grid", gap: 6, alignContent: "center" }}>
      {list.map((item, index) => {
        const value = num(item.value);
        const pct = total ? (value / total) * 100 : 0;
        return (
          <TipTarget key={item.name} tip={hoverTip(item.name, [["Value", valueFormatter(value)], ["Share", `${pct.toFixed(1)}%`], ["Rank", `#${index + 1}`]], "Full label and value from the app database.")} style={{ display: "grid", gridTemplateColumns: "108px 1fr 58px", gap: 8, alignItems: "center", fontSize: 11, cursor: "help" }}>
            <b style={{ minWidth: 0, color: "#f4f8ff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.name}</b>
            <div style={{ height: 12, borderRadius: 999, background: "rgba(148,163,184,.17)", overflow: "hidden" }}>
              <div style={{ width: `${Math.max(4, (value / max) * 100)}%`, height: "100%", borderRadius: 999, background: `linear-gradient(90deg,${color},rgba(255,255,255,.75))` }} />
            </div>
            <strong style={{ color: "#dce8f5", textAlign: "right", fontSize: 11 }}>{valueFormatter(value)}</strong>
          </TipTarget>
        );
      })}
    </div>
  );
}

function Trend({ data, color = "#21d4d0", valueFormatter = compact, showLabels = false, labelValues = true }) {
  const rows = safeArray(data).length ? safeArray(data) : MONTHS.map((name) => ({ name, value: 0 }));
  const max = Math.max(...rows.map((x) => num(x.value)), 1);
  const total = rows.reduce((sum, row) => sum + num(row.value), 0);
  const peak = rows.reduce((best, row) => (num(row.value) > num(best.value) ? row : best), rows[0] || { name: "-", value: 0 });
  return (
    <TipTarget tip={hoverTip("Trend Summary", [["Total", valueFormatter(total)], ["Peak month", `${peak?.name || "-"} / ${valueFormatter(peak?.value || 0)}`], ["Active months", rows.filter((r) => num(r.value) > 0).length]], total ? "Monthly trend has visible values and hover details." : "No monthly data found for this chart.")} style={{ height: "100%", display: "grid", gridTemplateRows: "16px 1fr 16px", gap: 2, cursor: "help" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: "#9fb3c8", fontSize: 9, fontWeight: 900, whiteSpace: "nowrap", overflow: "hidden" }}>
        <span>Total: <b style={{ color: "#ffffff" }}>{valueFormatter(total)}</b></span>
        <span>Peak: <b style={{ color }}>{peak?.name || "-"} {valueFormatter(peak?.value || 0)}</b></span>
      </div>
      <div style={{ minHeight: 0, display: "flex", alignItems: "end", gap: 6, borderLeft: "1px solid rgba(148,163,184,.18)", borderBottom: "1px solid rgba(148,163,184,.18)", padding: "14px 6px 0" }}>
        {rows.map((row) => {
          const value = num(row.value);
          const pct = total ? (value / total) * 100 : 0;
          const h = Math.max(4, (value / max) * 100);
          return (
            <TipTarget key={row.name} tip={hoverTip(`${row.name} Trend`, [["Month", row.name], ["Value", valueFormatter(value)], ["Share", `${pct.toFixed(1)}%`], ["Total", valueFormatter(total)]], total ? "Monthly value from selected records." : "No monthly records found for this chart.")} style={{ flex: 1, minHeight: 4, height: `${h}%`, borderRadius: "6px 6px 0 0", background: value > 0 ? `linear-gradient(180deg,${color},rgba(255,255,255,.55))` : "rgba(148,163,184,.22)", boxShadow: value > 0 ? `0 0 18px ${color}33` : "none", cursor: "help", position: "relative" }}>
              {labelValues && value > 0 && <span style={{ position: "absolute", left: "50%", top: -13, transform: "translateX(-50%)", color: "#eaf6ff", fontSize: 8, fontWeight: 950, whiteSpace: "nowrap", textShadow: "0 1px 4px #000" }}>{valueFormatter(value)}</span>}
            </TipTarget>
          );
        })}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(12,1fr)", gap: 5, color: "#70859c", fontSize: 8, textAlign: "center", fontWeight: 850 }}>{rows.map((r) => <span key={r.name}>{showLabels ? r.name : r.name.slice(0, 1)}</span>)}</div>
    </TipTarget>
  );
}

function Donut({ data, total, size = 132 }) {
  const rows = safeArray(data).filter((item) => num(item.value) > 0).slice(0, 5);
  const sum = rows.reduce((acc, item) => acc + num(item.value), 0);
  let start = 0;
  const gradient = rows.length ? rows.map((row, index) => {
    const pct = sum ? (num(row.value) / sum) * 100 : 0;
    const part = `${PALETTE[index % PALETTE.length]} ${start}% ${start + pct}%`;
    start += pct;
    return part;
  }).join(",") : "#26364d 0 100%";
  return (
    <div style={{ height: "100%", display: "grid", gridTemplateColumns: `${size}px 1fr`, gap: 12, alignItems: "center" }}>
      <TipTarget tip={hoverTip("Donut Summary", [["Total", total ?? sum], ["Visible categories", rows.length], ["Calculated total", sum]], "Hover over the legend items for category-level details.")} style={{ width: size, height: size, borderRadius: "50%", background: `conic-gradient(${gradient})`, display: "grid", placeItems: "center", position: "relative", margin: "auto", boxShadow: "0 0 30px rgba(33,212,208,.12)", cursor: "help" }}>
        <span style={{ position: "absolute", width: Math.round(size * .56), height: Math.round(size * .56), borderRadius: "50%", background: "#071421", boxShadow: "inset 0 0 18px rgba(0,0,0,.4)" }} />
        <strong style={{ position: "relative", zIndex: 1, fontSize: Math.round(size * .22), color: "#fff" }}>{total ?? sum}</strong>
      </TipTarget>
      <div style={{ display: "grid", gap: 6, minWidth: 0 }}>
        {rows.length ? rows.map((row, index) => {
          const value = num(row.value);
          const pct = sum ? (value / sum) * 100 : 0;
          return (
            <TipTarget key={row.name} tip={hoverTip(row.name, [["Count", value], ["Share", `${pct.toFixed(1)}%`], ["Total", total ?? sum]], "Full category name and chart share.")} style={{ display: "grid", gridTemplateColumns: "10px 1fr auto", gap: 7, alignItems: "center", fontSize: 11, cursor: "help" }}>
              <i style={{ width: 9, height: 9, borderRadius: 3, background: PALETTE[index % PALETTE.length] }} />
              <b style={{ color: "#e9f4ff", minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{row.name}</b>
              <span style={{ color: "#dce8f5", fontWeight: 900 }}>{row.value}</span>
            </TipTarget>
          );
        }) : <span style={{ color: "#8fa6bd", fontWeight: 850 }}>No data yet</span>}
      </div>
    </div>
  );
}

function Gauge({ value, label, color }) {
  const pct = Math.max(0, Math.min(100, num(value)));
  return (
    <TipTarget tip={hoverTip("Control Index", [["Index", `${Math.round(pct)} / 100`], ["Status", label], ["Color level", color]], "Calculated from open actions, incident rate, lost hours and near-miss records.")} style={{ display: "grid", gridTemplateColumns: "118px 1fr", gap: 14, alignItems: "center", height: "100%", cursor: "help" }}>
      <div style={{ width: 118, height: 118, borderRadius: "50%", background: `conic-gradient(${color} ${pct * 3.6}deg, rgba(148,163,184,.18) 0deg)`, display: "grid", placeItems: "center", position: "relative" }}>
        <span style={{ position: "absolute", width: 72, height: 72, borderRadius: "50%", background: "#071421" }} />
        <strong style={{ position: "relative", zIndex: 1, fontSize: 24 }}>{Math.round(pct)}</strong>
      </div>
      <div>
        <b style={{ display: "block", color, fontSize: 18, textTransform: "uppercase" }}>{label}</b>
        <p style={{ margin: "7px 0 0", color: "#b8c7d9", fontSize: 12, lineHeight: 1.35 }}>Calculated from open actions, incident rate, lost hours and near-miss records.</p>
      </div>
    </TipTarget>
  );
}

function FooterMetric({ label, value, color = "#f6bd2b" }) {
  return (
    <TipTarget tip={hoverTip(label, [["Value", value]], "Executive footer metric. Hover any dashboard item to see exact source details.")} style={{ ...S.glass, padding: "7px 9px", background: "linear-gradient(180deg,rgba(246,189,43,.12),rgba(8,15,22,.92))", borderColor: "rgba(246,189,43,.32)", cursor: "help" }}>
      <span style={{ display: "block", color: "#fff2bf", fontSize: 9, fontWeight: 950, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{label}</span>
      <strong style={{ display: "block", color, fontSize: 15, marginTop: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{value}</strong>
    </TipTarget>
  );
}

function LastIncidents({ rows }) {
  const list = latestRows(rows, 4);
  if (!list.length) return <Empty />;
  return (
    <div style={{ display: "grid", gap: 6, height: "100%", alignContent: "center" }}>
      {list.map((row) => {
        const date = text(pick(row, ["incidentDate", "date"], ""));
        const dept = text(pick(row, ["department", "dept"], "Unknown"));
        const body = text(pick(row, ["bodyPart", "injuryType"], "Incident"));
        const type = text(pick(row, ["accidentType", "incidentType", "classification"], "Incident"));
        const cause = text(pick(row, ["rootCauseCategory", "rootCause", "immediateCause"], "Not recorded"));
        const score = num(pick(row, ["riskScore"], 0));
        const level = riskLevel(score);
        return (
          <TipTarget key={row.id || `${date}-${dept}-${body}`} tip={hoverTip("Latest Incident", [["Date", date || "Not recorded"], ["Department", dept], ["Type", type], ["Body part", body], ["Root cause", cause], ["Lost hours", one(pick(row, ["lostHours", "lostTimeHours", "lostTime"], 0))], ["Risk level", level.label]], "Latest accident record details from Accident Entry / seed data.")} style={{ display: "grid", gridTemplateColumns: "64px 1fr 54px", gap: 8, alignItems: "center", fontSize: 10, color: "#dce8f5", padding: "5px 7px", border: "1px solid rgba(148,163,184,.16)", borderRadius: 10, background: "rgba(255,255,255,.025)", cursor: "help" }}>
            <b style={{ color: "#90a8bd" }}>{date ? date.slice(5) : "-"}</b>
            <span style={{ minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{dept} · {body}</span>
            <strong style={{ color: level.color, textAlign: "right" }}>{level.label}</strong>
          </TipTarget>
        );
      })}
    </div>
  );
}

function DualTrend({ working, lost }) {
  const workRows = safeArray(working).length ? safeArray(working) : MONTHS.map((name) => ({ name, value: 0 }));
  const lostRows = safeArray(lost).length ? safeArray(lost) : MONTHS.map((name) => ({ name, value: 0 }));
  const workMax = Math.max(...workRows.map((x) => num(x.value)), 1);
  const lostMax = Math.max(...lostRows.map((x) => num(x.value)), 1);
  const workTotal = workRows.reduce((s, x) => s + num(x.value), 0);
  const lostTotal = lostRows.reduce((s, x) => s + num(x.value), 0);
  return (
    <TipTarget tip={hoverTip("Work Hours vs Lost Hours", [["Working hours", compact(workTotal)], ["Lost hours", one(lostTotal)], ["Lost / 1M hrs", workTotal ? two((lostTotal * 1000000) / workTotal) : "0.00"]], "Blue bar = working hours. Yellow overlay = lost hours. Hover each month for exact values.")} style={{ height: "100%", display: "grid", gridTemplateRows: "17px 1fr 20px", gap: 4, cursor: "help" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: "#9fb3c8", fontSize: 9, fontWeight: 900 }}>
        <span>Working: <b style={{ color: "#45c8ff" }}>{compact(workTotal)}</b></span>
        <span>Lost: <b style={{ color: "#f6bd2b" }}>{one(lostTotal)}</b></span>
      </div>
      <div style={{ display: "flex", alignItems: "end", gap: 6, minHeight: 0, borderLeft: "1px solid rgba(148,163,184,.18)", borderBottom: "1px solid rgba(148,163,184,.18)", padding: "14px 6px 0" }}>
        {workRows.map((row, index) => {
          const workValue = num(row.value);
          const lostValue = num(lostRows[index]?.value);
          return (
            <TipTarget key={row.name} tip={hoverTip(`${row.name} Hours`, [["Month", row.name], ["Working hours", compact(workValue)], ["Lost hours", one(lostValue)], ["Lost / 1M hrs", workValue ? two((lostValue * 1000000) / workValue) : "0.00"]], "Blue bar = working hours. Yellow overlay = lost hours.")} style={{ flex: 1, height: "100%", display: "grid", alignItems: "end", gridTemplateRows: "1fr", cursor: "help", position: "relative" }}>
              {workValue > 0 && <span style={{ position: "absolute", left: "50%", top: -13, transform: "translateX(-50%)", color: "#eaf6ff", fontSize: 8, fontWeight: 950, whiteSpace: "nowrap", textShadow: "0 1px 4px #000" }}>{compact(workValue)}</span>}
              <div style={{ height: `${Math.max(4, (workValue / workMax) * 100)}%`, background: "linear-gradient(180deg,#45c8ff,#286988)", borderRadius: "5px 5px 0 0", position: "relative" }}>
                <span style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: `${Math.max(2, (lostValue / lostMax) * 45)}%`, background: lostValue > 0 ? "#f6bd2b" : "rgba(246,189,43,.25)", borderRadius: "5px 5px 0 0" }} />
              </div>
            </TipTarget>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 14, alignItems: "center", color: "#9fb3c8", fontSize: 10, fontWeight: 850 }}><span><i style={{ display: "inline-block", width: 10, height: 8, background: "#45c8ff", marginRight: 5 }} />Working hours</span><span><i style={{ display: "inline-block", width: 10, height: 8, background: "#f6bd2b", marginRight: 5 }} />Lost hours</span></div>
    </TipTarget>
  );
}

function DisplayHSEInner({ db, presentationMode }) {
  const now = useClock();
  const data = useMemo(() => {
    const accidents = getTable(db, "accidents");
    const trainings = getTable(db, "trainings");
    const correctiveActions = getTable(db, "correctiveActions");
    const nearMiss = getTable(db, "nearMiss");
    const workingHoursRows = getTable(db, "workingHours");
    const medicalExpenseRows = getTable(db, "medicalExpenses");

    const firstAid = accidents.filter(isFirstAid).length;
    const medical = accidents.filter(isMedical).length;
    const recordable = accidents.filter(isRecordable).length;
    const ltiCases = accidents.filter((row) => num(pick(row, ["lostHours", "lostTimeHours", "lostTime"], 0)) > 0).length;
    const lostHours = sumBy(accidents, ["lostHours", "lostTimeHours", "lostTime", "lost_hours"]);
    const monthlyMedicalRows = medicalExpenseRows.filter((row) => text(row.type).toLowerCase().includes("monthly"));
    const deptMedicalRows = medicalExpenseRows.filter((row) => text(row.type).toLowerCase().includes("department"));
    const accidentMedicalExpense = sumBy(accidents, ["medicalExpense", "medicalExpenseAmount", "medicalExpenseLKR", "medicalExpenseLkr", "medicalCost", "expense"]);
    const monthlyExpenseTotal = sumBy(monthlyMedicalRows, ["amountLkr", "amountLKR", "amount", "medicalExpenseAmount"]);
    const medicalExpense = monthlyExpenseTotal || accidentMedicalExpense || sumBy(medicalExpenseRows, ["amountLkr", "amountLKR", "amount", "medicalExpenseAmount"]);
    const workingHours = sumBy(workingHoursRows, ["workingHours", "totalWorkingHours", "regularHours", "hours"]);
    const pendingActions = correctiveActions.filter((row) => !hasAny(row, ["status", "caStatus", "verificationStatus"], ["closed", "completed", "verified"])).length;
    const closedActions = correctiveActions.length - pendingActions;
    const nearMissCount = nearMiss.length || accidents.filter((row) => hasAny(row, ["incidentType", "incidentCategory", "classification"], ["near miss"])).length;
    const unsafeCount = accidents.filter((row) => hasAny(row, ["incidentType", "incidentCategory", "classification", "accidentType"], ["unsafe"])).length;
    const observations = nearMissCount + unsafeCount;
    const trainingHours = sumBy(trainings, ["trainingHours", "hours", "duration"]);
    const trainingParticipants = sumBy(trainings, ["participants", "participantCount", "attendees"]);
    const afr = workingHours > 0 ? (accidents.length * 1000000) / workingHours : 0;
    const ltir = workingHours > 0 ? (ltiCases * 1000000) / workingHours : 0;
    const costRate = workingHours > 0 ? (medicalExpense * 1000000) / workingHours : 0;
    const avgRisk = accidents.length ? accidents.reduce((sum, row) => sum + num(pick(row, ["riskScore"], 0)), 0) / accidents.length : 0;
    const risk = riskLevel(avgRisk);
    const controlIndex = Math.max(0, Math.min(100, 100 - (pendingActions * 3 + afr * 0.8 + lostHours * 1.5 + Math.max(0, observations - 4) * 1.2)));
    const controlRisk = controlIndex >= 80 ? { label: "Controlled", color: "#21d4d0" } : controlIndex >= 60 ? { label: "Monitor", color: "#f6bd2b" } : { label: "Attention", color: "#ff4b5f" };

    const incidentTypes = [
      { name: "First Aid", value: firstAid },
      { name: "Medical", value: medical },
      { name: "Recordable", value: recordable },
      { name: "Lost Time", value: ltiCases },
      { name: "Near Miss", value: nearMissCount },
    ];
    const deptIncidents = groupCount(accidents, ["department", "dept"], "Unknown");
    const deptLost = groupSum(accidents, ["department", "dept"], ["lostHours", "lostTimeHours", "lostTime"], "Unknown");
    const injuryData = groupCount(accidents, ["bodyPart", "injuryType", "injuredBodyPart", "injuryCategory"], "Other");
    const causeData = groupCount(accidents, ["rootCauseCategory", "rootCause", "immediateCause", "causeCategory"], "Other");
    const actionStatus = [
      { name: "Open", value: pendingActions },
      { name: "Closed", value: closedActions },
    ];
    const monthlyIncidents = monthTrend(accidents, ["incidentDate", "date", "createdAt"]);
    const monthlyExpense = monthlyMedicalRows.length ? monthTrend(monthlyMedicalRows, ["date", "createdAt"], ["amountLkr", "amountLKR", "amount", "medicalExpenseAmount"]) : monthTrend(accidents, ["incidentDate", "date", "createdAt"], ["medicalExpense", "medicalExpenseAmount", "medicalExpenseLKR", "medicalExpenseLkr", "medicalCost", "expense"]);
    const monthlyWorking = monthTrend(workingHoursRows, ["date", "createdAt"], ["workingHours", "totalWorkingHours", "regularHours", "hours"]);
    const monthlyLost = monthTrend(workingHoursRows.length ? workingHoursRows : accidents, ["incidentDate", "date", "createdAt"], ["lostHours", "lostTimeHours", "lostTime"]);
    const medicalByDept = deptMedicalRows.length ? groupSum(deptMedicalRows, ["department", "dept"], ["amountLkr", "amountLKR", "amount", "medicalExpenseAmount"], "Unknown") : groupSum(accidents, ["department", "dept"], ["medicalExpense", "medicalExpenseAmount", "medicalExpenseLKR", "medicalExpenseLkr", "medicalCost", "expense"], "Unknown");

    return { accidents, trainings, correctiveActions, nearMiss, workingHoursRows, firstAid, medical, recordable, ltiCases, lostHours, medicalExpense, workingHours, pendingActions, closedActions, nearMissCount, unsafeCount, observations, trainingHours, trainingParticipants, afr, ltir, costRate, avgRisk, risk, controlIndex, controlRisk, incidentTypes, deptIncidents, deptLost, injuryData, causeData, actionStatus, monthlyIncidents, monthlyExpense, monthlyWorking, monthlyLost, medicalByDept };
  }, [db]);

  const periodText = data.accidents.length ? `YTD ${pick(data.accidents[0], ["year"], new Date().getFullYear())}` : "YTD 2026";
  const topDept = data.deptIncidents[0]?.name || "No incident hot spot";

  return (
    <TooltipProvider>
    <main style={S.page} className={`display-master-dashboard hse-display hse-pro-display ${presentationMode ? "is-presenting" : ""}`}>
      <header style={S.header}>
        <div style={{ ...S.glass, ...S.brand }}>
          <span style={S.logo}><img src={LOGO} alt="LAUGFS Rubber" style={{ maxWidth: 104, maxHeight: 36, objectFit: "contain" }} /></span>
          <div style={{ minWidth: 0 }}>
            <h1 style={S.title}>HSE <span style={S.gold}>MASTER</span> DASHBOARD</h1>
            <b style={{ display: "block", fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>LAUGFS Corporation (Rubber) Limited</b>
            <small style={{ ...S.cyan, display: "block", fontWeight: 900, fontSize: 11, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>Factory: Miriswaththa, Millewa, Horana, Sri Lanka</small>
          </div>
        </div>
        <div style={{ ...S.glass, ...S.clock }}>
          <strong style={{ color: "#e8f4ff", fontSize: 14 }}>{now.toLocaleDateString([], { day: "2-digit", month: "short", year: "numeric" })}</strong>
          <span style={{ ...S.cyan, fontSize: 22, fontWeight: 950, lineHeight: 1 }}>{now.toLocaleTimeString()}</span>
          <small style={{ color: "#8ea7bd", fontWeight: 850 }}>Live factory display</small>
        </div>
        <div style={{ ...S.glass, ...S.filters }}>
          <label><b style={{ ...S.cyan, fontSize: 10 }}>Year</b><input style={S.input} value="2026" readOnly /></label>
          <label><b style={{ ...S.cyan, fontSize: 10 }}>Period</b><input style={S.input} value="Full Year" readOnly /></label>
          <label><b style={{ ...S.cyan, fontSize: 10 }}>Mode</b><input style={S.input} value={presentationMode ? "Presentation" : "Dashboard"} readOnly /></label>
        </div>
      </header>

      <section style={S.kpiGrid}>
        <KpiCard label="Total Incidents" value={data.accidents.length} sub={periodText} color="#21d4d0" />
        <KpiCard label="First Aid" value={data.firstAid} sub="Minor treatment" color="#8cec5f" />
        <KpiCard label="Medical Cases" value={data.medical} sub="Treatment cases" color="#5d8cff" />
        <KpiCard label="Recordable" value={data.recordable} sub="Non-recordable excluded" color="#a970ff" />
        <KpiCard label="Lost Hours" value={one(data.lostHours)} sub={`${data.ltiCases} LTI cases`} color="#f6bd2b" />
        <KpiCard label="Medical Cost" value={shortMoney(data.medicalExpense)} sub={money(data.medicalExpense)} color="#21d4d0" />
        <KpiCard label="AFR / 1M hrs" value={two(data.afr)} sub={`${compact(data.workingHours)} work hrs`} color={data.afr > 25 ? "#ff4b5f" : "#8cec5f"} danger={data.afr > 25} />
        <KpiCard label="Open CAPA" value={data.pendingActions} sub={`${data.closedActions} closed`} color={data.pendingActions ? "#ff4b5f" : "#8cec5f"} danger={data.pendingActions > 0} />
      </section>

      <section style={S.bodyGrid}>
        <Panel title="Incident Performance" wide badge={{ label: `${data.accidents.length} cases`, color: "#21d4d0" }} details={[["Total incidents", data.accidents.length], ["First Aid", data.firstAid], ["Medical", data.medical], ["Lost time cases", data.ltiCases], ["Near Miss", data.nearMissCount]]}>
          <div style={{ height: "100%", display: "grid", gridTemplateColumns: "260px 1fr", gap: 12, minHeight: 0 }}>
            <Donut data={data.incidentTypes} total={data.accidents.length} size={132} />
            <div style={{ minHeight: 0, display: "grid", gridTemplateRows: "18px 1fr" }}>
              <strong style={{ color: "#dce8f5", fontSize: 11 }}>Monthly incident trend</strong>
              <Trend data={data.monthlyIncidents} color="#21d4d0" />
            </div>
          </div>
        </Panel>

        <Panel title="Department Hotspots" badge={{ label: topDept, color: "#f6bd2b" }} details={[["Top department", topDept], ["Departments", data.deptIncidents.length], ["Total incidents", data.accidents.length]]}>
          <BarList data={data.deptIncidents} color="#f6bd2b" rows={5} valueFormatter={(v) => `${Math.round(num(v))}`} />
        </Panel>

        <Panel title="Corrective Action Control" badge={{ label: data.pendingActions ? "Open actions" : "All closed", color: data.pendingActions ? "#ff4b5f" : "#8cec5f" }} details={[["Open actions", data.pendingActions], ["Closed actions", data.closedActions], ["Total CAPA", data.correctiveActions.length]]}>
          <Donut data={data.actionStatus} total={data.correctiveActions.length} size={120} />
        </Panel>

        <Panel title="Injury & Root Cause Intelligence" details={[["Body part categories", data.injuryData.length], ["Root cause categories", data.causeData.length], ["Total incidents", data.accidents.length]]}>
          <div style={{ height: "100%", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, minHeight: 0 }}>
            <div style={{ minHeight: 0 }}><div style={{ color: "#90a8bd", fontSize: 10, fontWeight: 950, marginBottom: 4 }}>BODY PARTS</div><BarList data={data.injuryData} color="#5d8cff" rows={4} valueFormatter={(v) => `${Math.round(num(v))}`} /></div>
            <div style={{ minHeight: 0 }}><div style={{ color: "#90a8bd", fontSize: 10, fontWeight: 950, marginBottom: 4 }}>ROOT CAUSES</div><BarList data={data.causeData} color="#a970ff" rows={4} valueFormatter={(v) => `${Math.round(num(v))}`} /></div>
          </div>
        </Panel>

        <Panel title="Cost & Downtime" badge={{ label: `${one(data.lostHours)} lost hrs`, color: "#f6bd2b" }} details={[["Medical cost", money(data.medicalExpense)], ["Lost hours", one(data.lostHours)], ["Cost / 1M hrs", shortMoney(data.costRate)]]}>
          <div style={{ height: "100%", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, minHeight: 0 }}>
            <div style={{ minHeight: 0 }}><div style={{ color: "#90a8bd", fontSize: 10, fontWeight: 950, marginBottom: 4 }}>MEDICAL COST TREND</div><Trend data={data.monthlyExpense} color="#21d4d0" valueFormatter={shortMoney} /></div>
            <div style={{ minHeight: 0 }}><div style={{ color: "#90a8bd", fontSize: 10, fontWeight: 950, marginBottom: 4 }}>COST BY DEPARTMENT</div><BarList data={data.medicalByDept} color="#45c8ff" rows={4} valueFormatter={shortMoney} /></div>
          </div>
        </Panel>

        <Panel title="Work Hours vs Lost Hours" badge={{ label: `${compact(data.workingHours)} hrs`, color: "#45c8ff" }} details={[["Working hours", compact(data.workingHours)], ["Lost hours", one(data.lostHours)], ["Lost time rate", two(data.ltir)]]}>
          <DualTrend working={data.monthlyWorking} lost={data.monthlyLost} />
        </Panel>

        <Panel title="Control Index & Latest Incidents" badge={{ label: data.controlRisk.label, color: data.controlRisk.color }} details={[["Control index", `${Math.round(data.controlIndex)} / 100`], ["Status", data.controlRisk.label], ["Latest incident records", data.accidents.length]]}>
          <div style={{ height: "100%", display: "grid", gridTemplateColumns: "1fr 1.2fr", gap: 12, minHeight: 0 }}>
            <Gauge value={data.controlIndex} label={data.controlRisk.label} color={data.controlRisk.color} />
            <LastIncidents rows={data.accidents} />
          </div>
        </Panel>
      </section>

      <footer style={S.footer}>
        <FooterMetric label="Executive Status" value={data.controlRisk.label} color={data.controlRisk.color} />
        <FooterMetric label="Working Hours" value={compact(data.workingHours)} color="#45c8ff" />
        <FooterMetric label="Lost Time Rate" value={two(data.ltir)} />
        <FooterMetric label="Cost / 1M hrs" value={shortMoney(data.costRate)} />
        <FooterMetric label="Near Miss" value={data.nearMissCount} color="#ff8c32" />
        <FooterMetric label="Safety Observations" value={data.observations} color="#21d4d0" />
        <FooterMetric label="Training Hours" value={one(data.trainingHours)} color="#8cec5f" />
        <FooterMetric label="Participants" value={data.trainingParticipants || "Not tracked"} color="#a970ff" />
      </footer>
    </main>
    </TooltipProvider>
  );
}

function DisplayHSE(props) {
  try {
    return <DisplayHSEInner {...props} />;
  } catch (error) {
    console.error("DisplayHSE pro display fallback:", error);
    return (
      <main style={S.page}>
        <h1 style={{ color: "#21d4d0" }}>HSE MASTER DASHBOARD</h1>
        <p>Dashboard loaded in safe mode.</p>
      </main>
    );
  }
}

export { DisplayHSE };
export default DisplayHSE;
