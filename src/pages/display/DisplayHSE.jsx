import React, { useEffect, useMemo, useState } from 'react';
import {
  buildHSEExecutiveModel,
  compactNumber,
  fixed,
  formatMoney,
  getHSEFilterOptions,
  HSE_MONTHS,
  standardRiskLevel,
} from '../../services/hseExecutiveAnalytics.js';

const LOGO = '/assets/laugfs-rubber-logo.webp';
const DB_KEY = 'hse_v0_2_temp_database';
const COLORS = ['#20d8d2', '#5d8cff', '#f8c93a', '#a970ff', '#ff8a42', '#79e76b', '#ff5570'];
const VIEW_ORDER = ['executive', 'incidents', 'leading', 'governance'];
const VIEW_LABELS = {
  executive: 'Executive Overview',
  incidents: 'Incident Intelligence',
  leading: 'Leading Indicators',
  governance: 'Cost & Governance',
};

const CSS = `
.hse-v3{width:100%;height:100vh;max-height:100vh;overflow:hidden;box-sizing:border-box;padding:7px;background:radial-gradient(circle at 12% -10%,rgba(32,216,210,.17),transparent 30%),linear-gradient(135deg,#020b14,#071827 48%,#03101c);color:#f4f9ff;font-family:Inter,"Segoe UI",Arial,sans-serif;display:grid;grid-template-rows:66px 34px 68px minmax(0,1fr) 32px;gap:7px;position:relative}
.hse-v3 *{box-sizing:border-box}.hse-v3 button,.hse-v3 select{font:inherit}
.hse-v3-glass{background:linear-gradient(180deg,rgba(14,35,56,.97),rgba(5,17,29,.98));border:1px solid rgba(32,216,210,.27);border-radius:13px;box-shadow:0 14px 34px rgba(0,0,0,.25),inset 0 1px 0 rgba(255,255,255,.05);overflow:hidden}
.hse-v3-header{display:grid;grid-template-columns:minmax(520px,1.65fr) 215px minmax(380px,1fr);gap:7px;min-height:0}
.hse-v3-brand{display:flex;align-items:center;gap:12px;padding:6px 11px}.hse-v3-logo{width:126px;height:46px;border-radius:10px;background:#fff;display:grid;place-items:center;flex:0 0 auto}.hse-v3-logo img{max-width:110px;max-height:38px;object-fit:contain}
.hse-v3-title{margin:0;font-size:clamp(21px,2vw,32px);line-height:1;letter-spacing:-.055em;font-weight:950;text-transform:uppercase;white-space:nowrap}.hse-v3-title b{color:#f8c93a}.hse-v3-company{display:block;font-size:12px;line-height:1.12;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hse-v3-site{display:block;color:#20d8d2;font-size:10px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hse-v3-clock{padding:7px 11px;display:grid;align-content:center;gap:1px}.hse-v3-clock strong{font-size:13px}.hse-v3-clock b{color:#20d8d2;font-size:21px;line-height:1}.hse-v3-clock small{color:#8da5bb;font-weight:800}
.hse-v3-filters{display:grid;grid-template-columns:.8fr 1fr 1.15fr;gap:7px;padding:7px 10px;align-items:end}.hse-v3-filters label{display:grid;gap:3px;min-width:0}.hse-v3-filters span{color:#20d8d2;font-size:9px;font-weight:950;text-transform:uppercase}.hse-v3-filters select{width:100%;height:30px;border:1px solid rgba(148,163,184,.36);border-radius:8px;background:#081523;color:#fff;font-weight:850;padding:0 8px;outline:none;min-width:0}.hse-v3-filters select:focus{border-color:#20d8d2}
.hse-v3-toolbar{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}.hse-v3-tabs{display:flex;gap:6px;min-width:0}.hse-v3-tab,.hse-v3-action{height:34px;border:1px solid rgba(148,163,184,.24);border-radius:10px;background:rgba(10,28,45,.88);color:#a9bdd1;font-weight:900;font-size:10px;padding:0 12px;cursor:pointer;white-space:nowrap}.hse-v3-tab:hover,.hse-v3-action:hover{border-color:rgba(32,216,210,.6);color:#fff}.hse-v3-tab.active{background:linear-gradient(135deg,#20d8d2,#1b8fb0);color:#03101b;border-color:transparent;box-shadow:0 0 18px rgba(32,216,210,.22)}.hse-v3-actions{display:flex;gap:6px}.hse-v3-action.on{color:#03101b;background:#f8c93a;border-color:#f8c93a}.hse-v3-action.primary{color:#03101b;background:#20d8d2;border-color:#20d8d2}
.hse-v3-kpis{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:7px;min-height:0}.hse-v3-kpi{padding:7px 9px;position:relative;cursor:help}.hse-v3-kpi:before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--accent)}.hse-v3-kpi span{display:block;color:#a8bdd1;font-size:8px;font-weight:950;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hse-v3-kpi strong{display:block;color:var(--accent);font-size:22px;line-height:1.05;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hse-v3-kpi small{display:block;color:#d9e5f2;font-size:9px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
.hse-v3-view{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr));gap:7px;min-height:0;overflow:hidden}.hse-v3-panel{padding:10px;display:grid;grid-template-rows:24px minmax(0,1fr);min-height:0;cursor:help;position:relative}.hse-v3-panel.span2{grid-column:span 2}.hse-v3-panel-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}.hse-v3-panel-title{margin:0;color:#20d8d2;font-size:11px;font-weight:950;text-transform:uppercase;letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hse-v3-badge{border-radius:999px;padding:3px 8px;color:#03101b;background:var(--badge,#20d8d2);font-size:9px;font-weight:950;white-space:nowrap}.hse-v3-panel-body{min-height:0;overflow:hidden}
.hse-v3-donut-wrap{height:100%;display:grid;grid-template-columns:132px 1fr;align-items:center;gap:11px}.hse-v3-donut{width:122px;height:122px;border-radius:50%;display:grid;place-items:center;position:relative;margin:auto;box-shadow:0 0 28px rgba(32,216,210,.12);cursor:pointer}.hse-v3-donut:after{content:"";position:absolute;width:66px;height:66px;border-radius:50%;background:#071421;box-shadow:inset 0 0 18px rgba(0,0,0,.5)}.hse-v3-donut strong{position:relative;z-index:1;font-size:24px}.hse-v3-legend{display:grid;gap:5px;min-width:0}.hse-v3-legend-row{display:grid;grid-template-columns:9px 1fr auto;gap:6px;align-items:center;font-size:10px;cursor:pointer}.hse-v3-legend-row i{width:8px;height:8px;border-radius:3px}.hse-v3-legend-row b{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hse-v3-legend-row span{font-weight:900;color:#dce8f5}
.hse-v3-bars{height:100%;display:grid;align-content:center;gap:5px}.hse-v3-bar-row{display:grid;grid-template-columns:112px 1fr 52px;gap:7px;align-items:center;font-size:10px;cursor:pointer}.hse-v3-bar-row b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hse-v3-track{height:10px;background:rgba(148,163,184,.17);border-radius:999px;overflow:hidden}.hse-v3-fill{height:100%;min-width:3px;border-radius:999px;background:linear-gradient(90deg,var(--bar),rgba(255,255,255,.72))}.hse-v3-bar-row strong{text-align:right;color:#dce8f5;font-size:10px}
.hse-v3-trend{height:100%;display:grid;grid-template-rows:17px minmax(0,1fr) 15px;gap:2px}.hse-v3-trend-summary{display:flex;justify-content:space-between;color:#91a8bd;font-size:8px;font-weight:900}.hse-v3-trend-plot{display:flex;align-items:end;gap:5px;min-height:0;border-left:1px solid rgba(148,163,184,.18);border-bottom:1px solid rgba(148,163,184,.18);padding:13px 5px 0}.hse-v3-col{flex:1;min-width:4px;border-radius:5px 5px 0 0;background:rgba(148,163,184,.18);position:relative;cursor:pointer}.hse-v3-col.active{background:linear-gradient(180deg,var(--col),rgba(255,255,255,.55));box-shadow:0 0 14px color-mix(in srgb,var(--col) 35%,transparent)}.hse-v3-col em{position:absolute;left:50%;top:-12px;transform:translateX(-50%);font-size:7px;font-weight:950;font-style:normal;white-space:nowrap}.hse-v3-months{display:grid;grid-template-columns:repeat(12,1fr);font-size:7px;color:#6f879e;text-align:center;font-weight:850}
.hse-v3-dual{height:100%;display:grid;grid-template-rows:17px minmax(0,1fr) 16px;gap:3px}.hse-v3-dual-plot{display:flex;align-items:end;gap:5px;border-left:1px solid rgba(148,163,184,.18);border-bottom:1px solid rgba(148,163,184,.18);padding:12px 5px 0;min-height:0}.hse-v3-dual-col{flex:1;height:100%;display:flex;align-items:end;gap:1px;cursor:pointer}.hse-v3-dual-col i{display:block;flex:1;border-radius:4px 4px 0 0;min-height:3px}.hse-v3-key{display:flex;gap:12px;font-size:8px;color:#9eb1c4;font-weight:850}.hse-v3-key i{display:inline-block;width:9px;height:7px;margin-right:4px}
.hse-v3-stacked{height:100%;display:grid;align-content:center;gap:6px}.hse-v3-stack-row{display:grid;grid-template-columns:98px 1fr 38px;gap:7px;align-items:center;font-size:9px;cursor:pointer}.hse-v3-stack-row>b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hse-v3-stack{height:12px;background:rgba(148,163,184,.16);border-radius:999px;display:flex;overflow:hidden}.hse-v3-stack i{height:100%;display:block}.hse-v3-stack-row strong{text-align:right}
.hse-v3-pareto{height:100%;display:grid;grid-template-rows:minmax(0,1fr) 15px;gap:3px}.hse-v3-pareto-plot{position:relative;display:flex;align-items:end;gap:7px;border-left:1px solid rgba(148,163,184,.18);border-bottom:1px solid rgba(148,163,184,.18);padding:15px 8px 0;min-height:0}.hse-v3-pareto-col{flex:1;position:relative;background:linear-gradient(180deg,#a970ff,rgba(255,255,255,.48));border-radius:5px 5px 0 0;cursor:pointer;min-width:8px}.hse-v3-pareto-col b{position:absolute;left:50%;top:-13px;transform:translateX(-50%);font-size:8px}.hse-v3-pareto-line{position:absolute;left:8px;right:8px;top:15px;bottom:0;pointer-events:none}.hse-v3-pareto-labels{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;text-align:center;color:#71889f;font-size:7px;font-weight:850}.hse-v3-pareto-labels span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hse-v3-heatmap{height:100%;display:grid;grid-template-columns:76px repeat(12,1fr);grid-auto-rows:1fr;gap:3px;align-items:stretch}.hse-v3-heat-label{display:flex;align-items:center;color:#b7c7d7;font-size:8px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hse-v3-heat-month{text-align:center;color:#71889f;font-size:7px;font-weight:900}.hse-v3-heat-cell{border-radius:4px;display:grid;place-items:center;font-size:8px;font-weight:950;cursor:pointer;border:1px solid rgba(255,255,255,.03)}
.hse-v3-risk-wrap{height:100%;display:grid;grid-template-columns:minmax(0,1fr) 132px;gap:10px}.hse-v3-riskmatrix{display:grid;grid-template-columns:20px repeat(5,1fr);grid-template-rows:repeat(5,1fr) 16px;gap:3px;min-height:0}.hse-v3-risk-label{display:grid;place-items:center;font-size:7px;color:#91a8bd;font-weight:900}.hse-v3-risk-cell{border-radius:5px;display:grid;place-items:center;font-size:9px;font-weight:950;cursor:pointer}.hse-v3-risk-summary{display:grid;align-content:center;gap:7px}.hse-v3-risk-summary div{padding:7px;border:1px solid rgba(148,163,184,.15);border-radius:9px;background:rgba(255,255,255,.025)}.hse-v3-risk-summary span{display:block;color:#91a8bd;font-size:8px;text-transform:uppercase;font-weight:900}.hse-v3-risk-summary b{display:block;font-size:16px;margin-top:2px}
.hse-v3-nearmiss{height:100%;display:grid;grid-template-rows:18px minmax(0,1fr) 16px;gap:3px}.hse-v3-nearmiss-plot{display:flex;align-items:end;gap:7px;border-left:1px solid rgba(148,163,184,.18);border-bottom:1px solid rgba(148,163,184,.18);padding:12px 7px 0;min-height:0}.hse-v3-nearmiss-col{flex:1;height:100%;display:flex;align-items:end;gap:2px;cursor:pointer}.hse-v3-nearmiss-col i{flex:1;display:block;border-radius:4px 4px 0 0;min-height:3px}
.hse-v3-gauge{height:100%;display:grid;grid-template-columns:118px 1fr;gap:12px;align-items:center}.hse-v3-gauge-ring{width:112px;height:112px;border-radius:50%;display:grid;place-items:center;position:relative}.hse-v3-gauge-ring:after{content:"";position:absolute;width:68px;height:68px;border-radius:50%;background:#071421}.hse-v3-gauge-ring strong{position:relative;z-index:1;font-size:23px}.hse-v3-gauge-copy b{font-size:17px;text-transform:uppercase}.hse-v3-gauge-copy p{margin:6px 0 0;color:#a9bdcf;font-size:10px;line-height:1.35}
.hse-v3-alerts{display:grid;gap:5px;align-content:center;height:100%}.hse-v3-alert{display:grid;grid-template-columns:7px 1fr auto;gap:7px;align-items:center;padding:6px 7px;border:1px solid rgba(148,163,184,.15);border-radius:9px;background:rgba(255,255,255,.025);cursor:pointer}.hse-v3-alert i{width:7px;height:100%;min-height:24px;border-radius:999px}.hse-v3-alert b{display:block;font-size:9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hse-v3-alert small{display:block;color:#8fa6bc;font-size:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hse-v3-alert strong{font-size:12px}
.hse-v3-latest{height:100%;display:grid;gap:4px;align-content:center}.hse-v3-case{display:grid;grid-template-columns:64px 74px 1fr 50px;gap:6px;align-items:center;padding:5px 6px;border:1px solid rgba(148,163,184,.14);border-radius:8px;background:rgba(255,255,255,.025);font-size:8px;cursor:pointer}.hse-v3-case b{color:#90a8bd}.hse-v3-case span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hse-v3-case strong{text-align:right}
.hse-v3-quality{height:100%;display:grid;grid-template-columns:116px 1fr;gap:10px;align-items:center}.hse-v3-quality-list{display:grid;gap:6px}.hse-v3-quality-row{display:grid;grid-template-columns:92px 1fr 36px;gap:6px;align-items:center;font-size:8px}.hse-v3-quality-row b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hse-v3-quality-row strong{text-align:right}
.hse-v3-history{height:100%;display:flex;align-items:end;gap:7px;border-left:1px solid rgba(148,163,184,.18);border-bottom:1px solid rgba(148,163,184,.18);padding:14px 7px 15px;position:relative}.hse-v3-history-col{flex:1;height:100%;display:flex;align-items:end;gap:2px;position:relative;cursor:pointer}.hse-v3-history-col i{flex:1;display:block;border-radius:4px 4px 0 0;min-height:3px}.hse-v3-history-col span{position:absolute;left:50%;bottom:-13px;transform:translateX(-50%);font-size:7px;color:#7890a6}.hse-v3-no-data{height:100%;display:grid;place-items:center;border:1px dashed rgba(148,163,184,.23);border-radius:10px;color:#8299ae;font-weight:850;font-size:10px}
.hse-v3-footer{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:7px;min-height:0}.hse-v3-footer-item{padding:5px 8px;background:linear-gradient(180deg,rgba(248,201,58,.13),rgba(7,15,23,.96));border-color:rgba(248,201,58,.32);cursor:help}.hse-v3-footer-item span{display:block;color:#fff0b6;font-size:7px;font-weight:950;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hse-v3-footer-item b{display:block;color:var(--accent,#f8c93a);font-size:12px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hse-v3-tooltip{position:fixed;z-index:999999;width:320px;pointer-events:none;background:linear-gradient(180deg,rgba(8,24,40,.99),rgba(2,9,17,.99));border:1px solid rgba(32,216,210,.48);border-radius:13px;box-shadow:0 20px 55px rgba(0,0,0,.5);padding:11px;color:#f8fbff}.hse-v3-tooltip h4{margin:0 0 7px;color:#20d8d2;font-size:11px;text-transform:uppercase}.hse-v3-tip-row{display:grid;grid-template-columns:1fr auto;gap:12px;font-size:10px;margin-top:4px}.hse-v3-tip-row span{color:#9fb2c5;overflow:hidden;text-overflow:ellipsis}.hse-v3-tip-row b{text-align:right;max-width:180px;overflow:hidden;text-overflow:ellipsis}.hse-v3-tooltip p{margin:8px 0 0;padding-top:7px;border-top:1px solid rgba(148,163,184,.18);color:#afc0d0;font-size:9px;line-height:1.35}
.hse-v3-modal{position:fixed;inset:0;z-index:999998;background:rgba(0,5,10,.78);backdrop-filter:blur(7px);display:grid;place-items:center;padding:26px}.hse-v3-modal-card{width:min(1180px,94vw);height:min(720px,88vh);background:linear-gradient(180deg,#0b2033,#06121e);border:1px solid rgba(32,216,210,.43);border-radius:17px;box-shadow:0 30px 90px rgba(0,0,0,.62);display:grid;grid-template-rows:58px minmax(0,1fr);overflow:hidden}.hse-v3-modal-head{display:flex;align-items:center;justify-content:space-between;padding:0 16px;border-bottom:1px solid rgba(148,163,184,.18)}.hse-v3-modal-head h2{margin:0;color:#20d8d2;font-size:17px}.hse-v3-modal-head button{border:0;border-radius:9px;background:#ff5570;color:white;font-weight:950;padding:8px 12px;cursor:pointer}.hse-v3-table-wrap{overflow:auto;padding:12px}.hse-v3-table{width:100%;border-collapse:collapse;font-size:10px}.hse-v3-table th{position:sticky;top:0;background:#0b2235;color:#20d8d2;text-align:left;padding:8px;border-bottom:1px solid rgba(32,216,210,.3);white-space:nowrap}.hse-v3-table td{padding:7px 8px;border-bottom:1px solid rgba(148,163,184,.12);color:#d8e4ef;max-width:280px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hse-v3-table tr:hover td{background:rgba(32,216,210,.05)}
@media(max-height:820px){.hse-v3{padding:5px;grid-template-rows:52px 30px 60px minmax(0,1fr) 29px;gap:5px}.hse-v3-header{gap:5px}.hse-v3-logo{height:40px;width:116px}.hse-v3-logo img{max-height:32px}.hse-v3-title{font-size:25px}.hse-v3-clock b{font-size:18px}.hse-v3-filters select{height:26px;font-size:10px}.hse-v3-toolbar button{height:30px}.hse-v3-kpis,.hse-v3-view,.hse-v3-footer{gap:5px}.hse-v3-kpi{padding:5px 8px}.hse-v3-kpi strong{font-size:19px}.hse-v3-panel{padding:8px;grid-template-rows:21px minmax(0,1fr)}.hse-v3-panel-title{font-size:10px}.hse-v3-donut{width:104px;height:104px}.hse-v3-donut:after{width:58px;height:58px}.hse-v3-donut-wrap{grid-template-columns:110px 1fr}.hse-v3-bar-row{grid-template-columns:92px 1fr 44px;font-size:8px;gap:5px}.hse-v3-track{height:8px}.hse-v3-gauge-ring{width:94px;height:94px}.hse-v3-gauge-ring:after{width:58px;height:58px}.hse-v3-gauge{grid-template-columns:100px 1fr}.hse-v3-footer-item{padding:4px 6px}.hse-v3-footer-item b{font-size:10px}}
@media(max-width:1450px){.hse-v3-header{grid-template-columns:minmax(420px,1.4fr) 190px minmax(330px,1fr)}.hse-v3-brand{gap:8px}.hse-v3-logo{width:108px}.hse-v3-title{font-size:25px}.hse-v3-tab,.hse-v3-action{padding:0 8px;font-size:9px}.hse-v3-panel{padding:8px}.hse-v3-donut-wrap{grid-template-columns:112px 1fr}.hse-v3-donut{width:104px;height:104px}.hse-v3-donut:after{width:58px;height:58px}.hse-v3-bar-row{grid-template-columns:90px 1fr 42px}.hse-v3-stack-row{grid-template-columns:78px 1fr 32px}.hse-v3-risk-wrap{grid-template-columns:minmax(0,1fr) 105px}}

.hse-v3-context{color:#8fa6bc;font-size:8px;font-weight:850;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hse-v3-chart-key{display:flex;gap:10px;align-items:center;color:#9db1c5;font-size:8px;font-weight:850;margin-bottom:4px;white-space:nowrap}.hse-v3-chart-key i{display:inline-block;width:9px;height:7px;border-radius:2px;margin-right:4px}
.hse-v3-pareto{grid-template-rows:16px minmax(0,1fr) 15px}.hse-v3-pareto-key{display:flex;gap:13px;align-items:center;color:#9db1c5;font-size:8px;font-weight:850}.hse-v3-pareto-key i{display:inline-block;width:18px;height:3px;margin-right:5px;vertical-align:middle}.hse-v3-pareto-key .bar{height:8px;background:#a970ff}.hse-v3-pareto-key .line{background:#20d8d2}.hse-v3-pareto-key .target{height:0;border-top:1px dashed #f8c93a;background:transparent}
.hse-v3-quality{height:100%;display:grid;grid-template-columns:94px minmax(0,1fr);gap:10px;align-items:center}.hse-v3-quality-score{width:88px;height:88px;border-radius:50%;display:grid;place-items:center;position:relative}.hse-v3-quality-score:after{content:"";position:absolute;width:55px;height:55px;border-radius:50%;background:#071421}.hse-v3-quality-score b{position:relative;z-index:1;font-size:19px}.hse-v3-quality-list{display:grid;grid-template-rows:repeat(4,minmax(0,1fr)) 27px;gap:4px;min-height:0}.hse-v3-quality-row{display:grid;grid-template-columns:88px 1fr 32px;gap:5px;align-items:center;font-size:7px;min-height:0}.hse-v3-quality-row b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hse-v3-quality-row strong{text-align:right}.hse-v3-quality-list .hse-v3-action{height:27px;font-size:8px;padding:0 7px}
.hse-v3-targets{height:100%;display:grid;align-content:center;gap:5px}.hse-v3-target-row{display:grid;grid-template-columns:1fr auto;gap:7px;align-items:center;padding:5px 7px;border:1px solid rgba(148,163,184,.14);border-radius:8px;background:rgba(255,255,255,.025);font-size:8px;cursor:help}.hse-v3-target-row b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hse-v3-target-row span{text-align:right;font-weight:950}.hse-v3-coverage{height:100%;display:grid;align-content:center;gap:5px}.hse-v3-coverage-row{display:grid;grid-template-columns:1fr auto;gap:8px;font-size:8px;padding:4px 6px;border-bottom:1px solid rgba(148,163,184,.1)}.hse-v3-coverage-row b{color:#9fb3c7}.hse-v3-coverage-row span{color:#e5eff8;font-weight:900}
.hse-v3-history-wrap{height:100%;display:grid;grid-template-rows:minmax(0,1fr) 15px;gap:3px}

/* HSE V0.3.2 HEADER BANNER FIT FIX START */
.hse-v3-brand{padding:4px 10px;gap:10px;align-items:center}
.hse-v3-brand>div{height:100%;min-width:0;display:grid;grid-template-rows:auto auto auto;align-content:center;overflow:hidden}
.hse-v3-logo{width:122px;height:44px}
.hse-v3-logo img{max-width:106px;max-height:34px}
.hse-v3-title{font-size:clamp(18px,1.7vw,28px);line-height:.92;letter-spacing:-.04em;overflow:hidden;text-overflow:ellipsis}
.hse-v3-company{font-size:10.5px;line-height:1.02;margin-top:2px}
.hse-v3-site{font-size:8.5px;line-height:1.02;margin-top:1px}
.hse-v3-context{display:none!important}
@media(max-width:1450px){.hse-v3-brand{padding:4px 8px;gap:8px}.hse-v3-logo{width:102px;height:40px}.hse-v3-logo img{max-width:90px;max-height:30px}.hse-v3-title{font-size:21px}.hse-v3-company{font-size:9.5px}.hse-v3-site{font-size:7.8px}}
@media(max-height:820px){.hse-v3-brand{padding:3px 8px}.hse-v3-logo{width:98px;height:36px}.hse-v3-logo img{max-width:86px;max-height:27px}.hse-v3-title{font-size:19px;line-height:.9}.hse-v3-company{font-size:8.8px;margin-top:1px}.hse-v3-site{font-size:7.2px;margin-top:0}}
/* HSE V0.3.2 HEADER BANNER FIT FIX END */


/* HSE V0.3.2 TIME CARD FIT FIX START */
.hse-v3-header{
  grid-template-columns:minmax(500px,1.55fr) 235px minmax(380px,1fr);
}
.hse-v3-clock{
  padding:4px 10px;
  display:grid;
  grid-template-rows:auto auto auto;
  align-content:center;
  gap:0;
  min-width:0;
  overflow:hidden;
}
.hse-v3-clock strong{
  display:block;
  font-size:10px;
  line-height:1;
  white-space:nowrap;
  overflow:hidden;
  text-overflow:ellipsis;
}
.hse-v3-clock b{
  display:block;
  color:#20d8d2;
  font-size:19px;
  line-height:.95;
  margin-top:1px;
  white-space:nowrap;
  overflow:hidden;
  text-overflow:ellipsis;
}
.hse-v3-clock small{
  display:grid;
  grid-template-rows:auto auto;
  gap:0;
  min-width:0;
  margin-top:3px;
  color:#8da5bb;
  font-size:7.7px;
  line-height:1.02;
  font-weight:800;
  overflow:hidden;
}
.hse-v3-clock small span{
  display:block;
  min-width:0;
  white-space:nowrap;
  overflow:hidden;
  text-overflow:ellipsis;
}
@media(max-width:1450px){
  .hse-v3-header{
    grid-template-columns:minmax(390px,1.35fr) 215px minmax(330px,1fr);
  }
  .hse-v3-clock{
    padding:4px 8px;
  }
  .hse-v3-clock strong{
    font-size:9px;
  }
  .hse-v3-clock b{
    font-size:17px;
  }
  .hse-v3-clock small{
    font-size:7px;
  }
}
@media(max-height:820px){
  .hse-v3-clock{
    padding:3px 8px;
  }
  .hse-v3-clock strong{
    font-size:8.5px;
  }
  .hse-v3-clock b{
    font-size:16px;
    line-height:.92;
  }
  .hse-v3-clock small{
    margin-top:2px;
    font-size:6.7px;
    line-height:1;
  }
}
/* HSE V0.3.2 TIME CARD FIT FIX END */

`;

function readDbFallback() {
  if (typeof localStorage === 'undefined') return {};
  try { return JSON.parse(localStorage.getItem(DB_KEY) || '{}'); } catch { return {}; }
}

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

const tipRows = (rows = []) => rows.filter(Boolean).map(([label, value]) => ({ label, value: value == null || value === '' ? '-' : String(value) }));

function TooltipLayer({ tip }) {
  if (!tip) return null;
  const width = 320;
  const height = 220;
  const left = Math.max(8, Math.min(tip.x + 16, window.innerWidth - width - 10));
  const top = Math.max(8, Math.min(tip.y + 16, window.innerHeight - height - 10));
  return <div className="hse-v3-tooltip" style={{ left, top }}><h4>{tip.title}</h4>{tip.rows.map((row, index) => <div className="hse-v3-tip-row" key={`${row.label}-${index}`}><span>{row.label}</span><b>{row.value}</b></div>)}{tip.note && <p>{tip.note}</p>}</div>;
}

function Hover({ title, rows, note, children, className = '', style, onClick, setTip }) {
  const payload = { title, rows: tipRows(rows), note };
  return <div className={className} style={style} onMouseEnter={(event) => setTip({ ...payload, x: event.clientX, y: event.clientY })} onMouseMove={(event) => setTip((current) => current ? { ...current, x: event.clientX, y: event.clientY } : current)} onMouseLeave={() => setTip(null)} onClick={onClick}>{children}</div>;
}

function Kpi({ label, value, sub, color, rows, setTip, onClick }) {
  return <Hover className="hse-v3-glass hse-v3-kpi" style={{ '--accent': color }} title={label} rows={rows || [['Value', value], ['Context', sub]]} note="Click chart elements to open supporting records." setTip={setTip} onClick={onClick}><span>{label}</span><strong>{value}</strong><small>{sub}</small></Hover>;
}

function Panel({ title, badge, badgeColor, children, span2 = false, rows, setTip }) {
  return <Hover className={`hse-v3-glass hse-v3-panel ${span2 ? 'span2' : ''}`} title={title} rows={rows || [['Panel', title], ['Action', 'Hover for values; click chart items for records']]} note="Values use the selected year, period and department filters." setTip={setTip}><div className="hse-v3-panel-head"><h3 className="hse-v3-panel-title">{title}</h3>{badge && <span className="hse-v3-badge" style={{ '--badge': badgeColor || '#20d8d2' }}>{badge}</span>}</div><div className="hse-v3-panel-body">{children}</div></Hover>;
}

function NoData({ text = 'No matching data' }) {
  return <div className="hse-v3-no-data">{text}</div>;
}

function Donut({ data, total, setTip, onSelect }) {
  const rows = (data || []).filter((item) => Number(item.value) > 0).slice(0, 6);
  const sum = rows.reduce((value, item) => value + Number(item.value || 0), 0);
  let start = 0;
  const gradient = rows.length ? rows.map((row, index) => {
    const pct = sum ? Number(row.value) / sum * 100 : 0;
    const part = `${COLORS[index % COLORS.length]} ${start}% ${start + pct}%`;
    start += pct;
    return part;
  }).join(',') : '#26364d 0 100%';
  return <div className="hse-v3-donut-wrap"><Hover className="hse-v3-donut" style={{ background: `conic-gradient(${gradient})` }} title="Chart total" rows={[['Total', total ?? sum], ['Categories', rows.length]]} note="The center total uses mutually exclusive incident categories." setTip={setTip} onClick={() => onSelect?.('All categories', rows.flatMap((item) => item.records || []))}><strong>{total ?? sum}</strong></Hover><div className="hse-v3-legend">{rows.length ? rows.map((row, index) => { const pct = sum ? row.value / sum * 100 : 0; return <Hover key={row.name} className="hse-v3-legend-row" title={row.name} rows={[['Count', row.value], ['Share', `${fixed(pct, 1)}%`]]} note="Click to see the supporting records." setTip={setTip} onClick={() => onSelect?.(row.name, row.records || [])}><i style={{ background: COLORS[index % COLORS.length] }} /><b>{row.name}</b><span>{row.value}</span></Hover>; }) : <span>No data</span>}</div></div>;
}

function BarList({ data, color = '#20d8d2', formatter = compactNumber, limit = 6, setTip, onSelect }) {
  const rows = (data || []).filter((item) => Number(item.value) > 0).slice(0, limit);
  if (!rows.length) return <NoData />;
  const max = Math.max(...rows.map((item) => Number(item.value || 0)), 1);
  const total = rows.reduce((value, item) => value + Number(item.value || 0), 0);
  return <div className="hse-v3-bars">{rows.map((item, index) => <Hover key={`${item.name}-${index}`} className="hse-v3-bar-row" title={item.name} rows={[['Value', formatter(item.value)], ['Share', `${fixed(total ? item.value / total * 100 : 0, 1)}%`], ['Rank', `#${index + 1}`]]} note="Click to open records in this group." setTip={setTip} onClick={() => onSelect?.(item.name, item.records || [])}><b>{item.name}</b><div className="hse-v3-track"><div className="hse-v3-fill" style={{ '--bar': color, width: `${Math.max(2, item.value / max * 100)}%` }} /></div><strong>{formatter(item.value)}</strong></Hover>)}</div>;
}

function Trend({ data, color = '#20d8d2', formatter = compactNumber, setTip, onSelect }) {
  const rows = data || HSE_MONTHS.map((name) => ({ name, value: 0, records: [] }));
  const max = Math.max(...rows.map((item) => Number(item.value || 0)), 1);
  const total = rows.reduce((value, item) => value + Number(item.value || 0), 0);
  const peak = rows.reduce((best, item) => Number(item.value || 0) > Number(best.value || 0) ? item : best, rows[0] || { name: '-', value: 0 });
  return <div className="hse-v3-trend"><div className="hse-v3-trend-summary"><span>Total <b>{formatter(total)}</b></span><span>Peak <b style={{ color }}>{peak.name} {formatter(peak.value)}</b></span></div><div className="hse-v3-trend-plot">{rows.map((item) => { const value = Number(item.value || 0); return <Hover key={item.name} className={`hse-v3-col ${value > 0 ? 'active' : ''}`} style={{ '--col': color, height: `${Math.max(3, value / max * 100)}%` }} title={`${item.name} trend`} rows={[['Month', item.name], ['Value', formatter(value)], ['Share', `${fixed(total ? value / total * 100 : 0, 1)}%`]]} note="Click to open records for this month." setTip={setTip} onClick={() => onSelect?.(item.name, item.records || [])}>{value > 0 && <em>{formatter(value)}</em>}</Hover>; })}</div><div className="hse-v3-months">{rows.map((item) => <span key={item.name}>{item.name.slice(0, 1)}</span>)}</div></div>;
}

function DualTrend({ primary, secondary, primaryKey = 'value', secondaryKey = 'secondary', primaryLabel, secondaryLabel, primaryColor = '#45c8ff', secondaryColor = '#f8c93a', primaryFormatter = compactNumber, secondaryFormatter = compactNumber, setTip, onSelect }) {
  const rows = (primary || []).map((item, index) => ({ ...item, secondaryValue: Number(secondary?.[index]?.[secondaryKey] ?? secondary?.[index]?.value ?? item[secondaryKey] ?? 0), primaryValue: Number(item[primaryKey] ?? item.value ?? 0), records2: secondary?.[index]?.records || [] }));
  const pMax = Math.max(...rows.map((row) => row.primaryValue), 1);
  const sMax = Math.max(...rows.map((row) => row.secondaryValue), 1);
  const pTotal = rows.reduce((value, row) => value + row.primaryValue, 0);
  const sTotal = rows.reduce((value, row) => value + row.secondaryValue, 0);
  return <div className="hse-v3-dual"><div className="hse-v3-trend-summary"><span>{primaryLabel}: <b style={{ color: primaryColor }}>{primaryFormatter(pTotal)}</b></span><span>{secondaryLabel}: <b style={{ color: secondaryColor }}>{secondaryFormatter(sTotal)}</b></span></div><div className="hse-v3-dual-plot">{rows.map((row) => <Hover key={row.name} className="hse-v3-dual-col" title={`${row.name} comparison`} rows={[[primaryLabel, primaryFormatter(row.primaryValue)], [secondaryLabel, secondaryFormatter(row.secondaryValue)]]} note="Click to open source records for this month." setTip={setTip} onClick={() => onSelect?.(row.name, [...(row.records || []), ...(row.records2 || [])])}><i style={{ height: `${Math.max(3, row.primaryValue / pMax * 100)}%`, background: `linear-gradient(180deg,${primaryColor},#286988)` }} /><i style={{ height: `${Math.max(3, row.secondaryValue / sMax * 100)}%`, background: `linear-gradient(180deg,${secondaryColor},#9a6713)` }} /></Hover>)}</div><div className="hse-v3-key"><span><i style={{ background: primaryColor }} />{primaryLabel}</span><span><i style={{ background: secondaryColor }} />{secondaryLabel}</span></div></div>;
}

function StackedDepartments({ rows, setTip, onSelect }) {
  const list = (rows || []).slice(0, 7);
  if (!list.length) return <NoData />;
  const max = Math.max(...list.map((row) => row.total), 1);
  return <div style={{ height: '100%', display: 'grid', gridTemplateRows: '15px minmax(0,1fr)', gap: 3 }}><div className="hse-v3-chart-key"><span><i style={{ background: '#79e76b' }} />First Aid</span><span><i style={{ background: '#5d8cff' }} />Medical</span><span><i style={{ background: '#a970ff' }} />Recordable</span></div><div className="hse-v3-stacked">{list.map((row) => <Hover key={row.name} className="hse-v3-stack-row" title={row.name} rows={[["Total cases", row.total], ["First Aid", row.firstAid], ["Medical", row.medical], ["Recordable", row.recordable], ["Approved LTI", row.ltiCases], ["Lost hours", fixed(row.lostHours, 2)], ["Internal hotspot index", fixed(row.internalRiskIndex, 0)]]} note="Internal hotspot index = cases×10 + approved LTI×25 + lost hours×3 + recordable×20. It is not an external certification score." setTip={setTip} onClick={() => onSelect?.(row.name, row.records)}><b>{row.name}</b><div className="hse-v3-stack" style={{ width: `${Math.max(18, row.total / max * 100)}%` }}><i style={{ width: `${row.total ? row.firstAid / row.total * 100 : 0}%`, background: '#79e76b' }} /><i style={{ width: `${row.total ? row.medical / row.total * 100 : 0}%`, background: '#5d8cff' }} /><i style={{ width: `${row.total ? row.recordable / row.total * 100 : 0}%`, background: '#a970ff' }} /><i style={{ width: `${row.total ? row.other / row.total * 100 : 0}%`, background: '#ff8a42' }} /></div><strong>{row.total}</strong></Hover>)}</div></div>;
}

function ParetoChart({ data, setTip, onSelect }) {
  const rows = (data || []).slice(0, 8);
  if (!rows.length) return <NoData />;
  const max = Math.max(...rows.map((row) => row.value), 1);
  const points = rows.map((row, index) => `${rows.length === 1 ? 50 : index / (rows.length - 1) * 100},${100 - row.cumulative}`).join(' ');
  return <div className="hse-v3-pareto"><div className="hse-v3-pareto-key"><span><i className="bar" />Cases</span><span><i className="line" />Cumulative %</span><span><i className="target" />80% threshold</span></div><div className="hse-v3-pareto-plot">{rows.map((row) => <Hover key={row.name} className="hse-v3-pareto-col" style={{ height: `${Math.max(4, row.value / max * 100)}%` }} title={row.name} rows={[["Cases", row.value], ["Share", `${fixed(row.share, 1)}%`], ["Cumulative", `${fixed(row.cumulative, 1)}%`], ["Rank", `#${row.rank}`]]} note="Pareto analysis identifies the few causes driving most incidents." setTip={setTip} onClick={() => onSelect?.(row.name, row.records)}><b>{row.value}</b></Hover>)}<svg className="hse-v3-pareto-line" viewBox="0 0 100 100" preserveAspectRatio="none"><line x1="0" x2="100" y1="20" y2="20" stroke="#f8c93a" strokeDasharray="3 2" strokeWidth="1" vectorEffect="non-scaling-stroke" /><polyline points={points} fill="none" stroke="#20d8d2" strokeWidth="2" vectorEffect="non-scaling-stroke" /></svg></div><div className="hse-v3-pareto-labels">{rows.map((row) => <span key={row.name} title={row.name}>{row.name}</span>)}</div></div>;
}

function Heatmap({ cells, departments, setTip, onSelect }) {
  const max = Math.max(...(cells || []).map((cell) => cell.value), 1);
  if (!departments?.length) return <NoData />;
  const cellMap = new Map((cells || []).map((cell) => [`${cell.department}-${cell.month}`, cell]));
  return <div className="hse-v3-heatmap"><span /><>{HSE_MONTHS.map((month) => <span className="hse-v3-heat-month" key={month}>{month}</span>)}</>{departments.map((department) => <React.Fragment key={department}><span className="hse-v3-heat-label">{department}</span>{HSE_MONTHS.map((month) => { const cell = cellMap.get(`${department}-${month}`) || { value: 0, records: [] }; const alpha = cell.value ? .18 + cell.value / max * .78 : .045; return <Hover key={`${department}-${month}`} className="hse-v3-heat-cell" style={{ background: `rgba(255,85,112,${alpha})`, color: cell.value ? '#fff' : '#5e7489' }} title={`${department} · ${month}`} rows={[["Cases", cell.value]]} note="Click to open department/month cases." setTip={setTip} onClick={() => onSelect?.(`${department} · ${month}`, cell.records)}>{cell.value || ''}</Hover>; })}</React.Fragment>)}</div>;
}

function RiskMatrix({ cells, setTip, onSelect }) {
  const high = (cells || []).filter((cell) => cell.score >= 10).reduce((total, cell) => total + cell.value, 0);
  const medium = (cells || []).filter((cell) => cell.score >= 5 && cell.score < 10).reduce((total, cell) => total + cell.value, 0);
  const low = (cells || []).filter((cell) => cell.score < 5).reduce((total, cell) => total + cell.value, 0);
  const color = (score) => score >= 17 ? '#ff3858' : score >= 10 ? '#ff7849' : score >= 5 ? '#f8c93a' : '#3ee9b3';
  return <div className="hse-v3-risk-wrap"><div className="hse-v3-riskmatrix">{[5,4,3,2,1].map((severity) => <React.Fragment key={severity}><span className="hse-v3-risk-label">S{severity}</span>{[1,2,3,4,5].map((likelihood) => { const cell = cells.find((item) => item.severity === severity && item.likelihood === likelihood) || { value: 0, records: [], score: severity * likelihood }; return <Hover key={`${severity}-${likelihood}`} className="hse-v3-risk-cell" style={{ background: color(cell.score), color: '#06101a', opacity: cell.value ? 1 : .45 }} title={`Risk ${severity} × ${likelihood}`} rows={[['Risk score', cell.score], ['Cases', cell.value], ['Severity', severity], ['Likelihood', likelihood]]} note="Click to inspect cases in this risk cell." setTip={setTip} onClick={() => onSelect?.(`Risk ${cell.score}`, cell.records)}>{cell.value || ''}</Hover>; })}</React.Fragment>)}<span /><>{[1,2,3,4,5].map((likelihood) => <span className="hse-v3-risk-label" key={likelihood}>L{likelihood}</span>)}</></div><div className="hse-v3-risk-summary"><div><span>High / Critical</span><b style={{ color: '#ff5570' }}>{high}</b></div><div><span>Medium</span><b style={{ color: '#f8c93a' }}>{medium}</b></div><div><span>Low</span><b style={{ color: '#3ee9b3' }}>{low}</b></div></div></div>;
}

function NearMissTrend({ rows, setTip, onSelect }) {
  const max = Math.max(...(rows || []).flatMap((row) => [row.hseTeam, row.shopFloor]), 1);
  const total = (rows || []).reduce((value, row) => value + row.reported, 0);
  return <div className="hse-v3-nearmiss"><div className="hse-v3-trend-summary"><span>Total reported <b>{compactNumber(total)}</b></span><span>HSE / Shop-floor sources</span></div><div className="hse-v3-nearmiss-plot">{(rows || []).map((row) => <Hover key={row.name} className="hse-v3-nearmiss-col" title={`${row.name} observations`} rows={[['Total reported', row.reported], ['HSE team', row.hseTeam], ['Shop floor', row.shopFloor], ['Completed', row.completed], ['Pending', row.pending]]} note="Click to open monthly observation summary." setTip={setTip} onClick={() => onSelect?.(`${row.name} observations`, row.records)}><i style={{ height: `${Math.max(3, row.hseTeam / max * 100)}%`, background: 'linear-gradient(180deg,#20d8d2,#147d84)' }} /><i style={{ height: `${Math.max(3, row.shopFloor / max * 100)}%`, background: 'linear-gradient(180deg,#f8c93a,#9b6b12)' }} /></Hover>)}</div><div className="hse-v3-key"><span><i style={{ background: '#20d8d2' }} />HSE team</span><span><i style={{ background: '#f8c93a' }} />Shop floor</span></div></div>;
}

function Gauge({ value, label, color, copy, setTip, rows }) {
  const pct = Math.max(0, Math.min(100, Number(value || 0)));
  return <Hover className="hse-v3-gauge" title={label} rows={rows || [['Score', `${fixed(pct, 1)}%`]]} note={copy} setTip={setTip}><div className="hse-v3-gauge-ring" style={{ background: `conic-gradient(${color} ${pct * 3.6}deg,rgba(148,163,184,.18) 0deg)` }}><strong>{Math.round(pct)}</strong></div><div className="hse-v3-gauge-copy"><b style={{ color }}>{label}</b><p>{copy}</p></div></Hover>;
}

function Alerts({ items, setTip, onSelect }) {
  if (!items?.length) return <NoData text="No current management alerts" />;
  const color = { critical: '#ff5570', warning: '#f8c93a', info: '#20d8d2' };
  return <div className="hse-v3-alerts">{items.slice(0, 5).map((item, index) => <Hover key={`${item.title}-${index}`} className="hse-v3-alert" title={item.title} rows={[['Priority', item.level.toUpperCase()], ['Records', item.records?.length || 0]]} note={item.detail} setTip={setTip} onClick={() => onSelect?.(item.title, item.records || [])}><i style={{ background: color[item.level] || '#20d8d2' }} /><div><b>{item.title}</b><small>{item.detail}</small></div><strong style={{ color: color[item.level] || '#20d8d2' }}>›</strong></Hover>)}</div>;
}

function LatestIncidents({ rows, setTip, onSelect }) {
  if (!rows?.length) return <NoData />;
  return <div className="hse-v3-latest">{rows.slice(0, 6).map((row) => { const date = String(row.incidentDate || row.accidentDate || row.date || '').slice(5); const score = Number(row.riskScore || Number(row.severity || 0) * Number(row.likelihood || 0)); const risk = standardRiskLevel(score); const color = risk === 'Critical' || risk === 'High' ? '#ff5570' : risk === 'Medium' ? '#f8c93a' : '#3ee9b3'; return <Hover key={row.id || row.caseId} className="hse-v3-case" title={row.caseId || 'Incident'} rows={[["Date", row.incidentDate || row.accidentDate || row.date], ["Department", row.department], ["Employee", row.employeeName || '-'], ["Type", row.accidentType || row.recordability], ["Body part", row.bodyPart || row.injuryType], ["Risk score", score], ["Standard risk level", risk], ["Lost hours", fixed(row.lostHours ?? row.lostTimeHours, 2)], ["Root cause", row.rootCauseCategory || row.rootCause]]} note="Standard 5×5 risk bands are used consistently. Click for the full record." setTip={setTip} onClick={() => onSelect?.(row.caseId || 'Incident', [row])}><b>{date || '-'}</b><span>{row.department || 'Unknown'}</span><span>{row.bodyPart || row.injuryType || row.incidentDescription}</span><strong style={{ color }}>{risk}</strong></Hover>; })}</div>;
}

function HistoryChart({ rows, setTip, onSelect }) {
  const list = (rows || []).slice(-10);
  if (!list.length) return <NoData />;
  const max = Math.max(...list.flatMap((row) => [row.tf, row.ts]), 1);
  return <div className="hse-v3-history-wrap"><div className="hse-v3-history">{list.map((row) => <Hover key={row.year} className="hse-v3-history-col" title={`${row.year} safety history`} rows={[["Fatalities (TF)", row.tf], ["Recordable cases (TS)", row.ts]]} note="Historical safety series from the ESG workbook." setTip={setTip} onClick={() => onSelect?.(`${row.year} TF / TS`, row.records)}><i style={{ height: `${Math.max(3, row.tf / max * 100)}%`, background: '#ff5570' }} /><i style={{ height: `${Math.max(3, row.ts / max * 100)}%`, background: '#a970ff' }} /><span>{String(row.year).slice(2)}</span></Hover>)}</div><div className="hse-v3-key"><span><i style={{ background: '#ff5570' }} />TF fatalities</span><span><i style={{ background: '#a970ff' }} />TS recordable cases</span></div></div>;
}

function QualityPanel({ quality, setTip, onSelect }) {
  const color = quality.color || (quality.score >= 90 ? '#3ee9b3' : quality.score >= 75 ? '#f8c93a' : '#ff5570');
  return <div className="hse-v3-quality"><Hover className="hse-v3-quality-score" style={{ background: `conic-gradient(${color} ${Math.max(0, Math.min(100, quality.score)) * 3.6}deg,rgba(148,163,184,.18) 0deg)` }} title="Internal Data Completeness" rows={[["Completeness", `${fixed(quality.score, 1)}%`], ["Open issues", quality.issues.length]]} note="Internal completeness and reconciliation indicator; not an external certification rating." setTip={setTip}><b>{Math.round(quality.score)}</b></Hover><div className="hse-v3-quality-list">{quality.metrics.map((item) => <Hover className="hse-v3-quality-row" key={item.name} title={item.name} rows={[["Completeness", `${fixed(item.value, 1)}%`], ["Records", item.count]]} note="Required-field completeness for this source." setTip={setTip}><b>{item.name}</b><div className="hse-v3-track"><div className="hse-v3-fill" style={{ '--bar': item.value >= 90 ? '#3ee9b3' : item.value >= 75 ? '#f8c93a' : '#ff5570', width: `${item.value}%` }} /></div><strong>{Math.round(item.value)}%</strong></Hover>)}<button className="hse-v3-action" onClick={() => onSelect?.('Data-quality issues', quality.issues)}>Open {quality.issues.length} issues</button></div></div>;
}

function TargetPanel({ model, setTip }) {
  const rows = model.targetStatus || [];
  if (!model.targets?.configured) return <div className="hse-v3-no-data">Targets not configured · Admin → Company Settings</div>;
  return <div className="hse-v3-targets">{rows.slice(0, 6).map((item) => <Hover key={item.name} className="hse-v3-target-row" title={item.name} rows={[["Actual", item.actual == null ? 'N/A' : item.actual], ["Target", item.target == null ? 'N/A' : item.target], ["Status", item.status]]} note={`Annual target year: ${model.targets.year}`} setTip={setTip}><b>{item.name}</b><span style={{ color: item.color }}>{item.display}</span></Hover>)}</div>;
}

function CoveragePanel({ coverage, setTip }) {
  return <div className="hse-v3-coverage">{coverage.rows.map((item) => <Hover key={item.name} className="hse-v3-coverage-row" title={`${item.name} data freshness`} rows={[["Latest data", item.value]]} note="Different HSE modules can have different reporting cut-off dates." setTip={setTip}><b>{item.name}</b><span>{item.value}</span></Hover>)}</div>;
}

function DrillModal({ drill, onClose }) {
  if (!drill) return null;
  const records = Array.isArray(drill.records) ? drill.records : [];
  const preferred = ['caseId','actionId','nearMissId','trainingId','date','incidentDate','trainingDate','department','employeeName','accidentType','recordability','bodyPart','rootCauseCategory','riskLevel','lostHours','medicalExpenseAmount','status','caStatus','targetDate','trainingTopic','trainingHours','participants','totalReported','completed','pending','title','detail','value'];
  const available = new Set(records.flatMap((row) => row && typeof row === 'object' ? Object.keys(row) : []));
  const columns = preferred.filter((key) => available.has(key)).slice(0, 12);
  if (!columns.length && records.length) columns.push(...Object.keys(records[0]).slice(0, 10));
  return <div className="hse-v3-modal" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><div className="hse-v3-modal-card"><div className="hse-v3-modal-head"><div><h2>{drill.title}</h2><small>{records.length} supporting record{records.length === 1 ? '' : 's'}</small></div><button onClick={onClose}>Close</button></div><div className="hse-v3-table-wrap">{records.length ? <table className="hse-v3-table"><thead><tr>{columns.map((column) => <th key={column}>{column.replace(/([A-Z])/g, ' $1')}</th>)}</tr></thead><tbody>{records.slice(0, 100).map((row, index) => <tr key={row?.id || index}>{columns.map((column) => <td key={column} title={String(row?.[column] ?? '')}>{typeof row?.[column] === 'object' ? JSON.stringify(row[column]) : String(row?.[column] ?? '-')}</td>)}</tr>)}</tbody></table> : <div className="hse-v3-no-data">No row-level records are available for this summary.</div>}</div></div></div>;
}

function ExecutiveView({ model, setTip, openDrill }) {
  const k = model.kpis;
  const incidentOpen = model.source.incidentCapa.filter((row) => !['closed','completed','verified'].some((status) => String(row.status || row.caStatus || row.verificationStatus || '').toLowerCase().includes(status)));
  const incidentClosed = model.source.incidentCapa.filter((row) => !incidentOpen.includes(row));
  return <div className="hse-v3-view"><Panel title="Incident Performance" badge={`${k.totalCases} cases`} badgeColor="#20d8d2" span2 setTip={setTip} rows={[["Cases", k.totalCases], ["All incident rate", k.allIncidentRate == null ? 'N/A' : fixed(k.allIncidentRate, 2)], ["Approved LTI cases", k.ltiCases], ["Data period", model.coverage.periodLabel]]}><div style={{ height: '100%', display: 'grid', gridTemplateColumns: '215px 1fr', gap: 10 }}><Donut data={model.incidentMix} total={k.totalCases} setTip={setTip} onSelect={(title, records) => openDrill(title, records)} /><Trend data={model.monthlyIncidents} color="#20d8d2" setTip={setTip} onSelect={(title, records) => openDrill(`Incidents · ${title}`, records)} /></div></Panel><Panel title="Department Hotspots · Internal Index" badge={model.departmentSummary[0]?.name || 'No data'} badgeColor="#f8c93a" setTip={setTip} rows={[["Scope", model.rateScope.scope], ["Formula", "Cases×10 + LTI×25 + lost hrs×3 + recordable×20"]]}><BarList data={model.departmentSummary.map((row) => ({ ...row, value: row.internalRiskIndex }))} color="#f8c93a" formatter={(value) => fixed(value, 0)} setTip={setTip} onSelect={(title, records) => openDrill(title, records)} /></Panel><Panel title="Action Control · Separated" badge={`${k.openCapa} incident CAPA`} badgeColor={k.openCapa ? '#ff5570' : '#3ee9b3'} setTip={setTip} rows={[["Open incident CAPA", k.openCapa], ["Closed incident CAPA", k.closedCapa], ["Observation actions pending", k.observationPending], ["Observation unclassified", k.observationUnclassified]]}><div style={{ height: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}><Donut data={[{ name: 'Open Incident CAPA', value: k.openCapa, records: incidentOpen },{ name: 'Closed Incident CAPA', value: k.closedCapa, records: incidentClosed }]} total={k.openCapa + k.closedCapa} setTip={setTip} onSelect={(title, records) => openDrill(title, records)} /><Gauge value={k.observationClosureAllRate || 0} label="All-Report Closure" color={(k.observationClosureAllRate || 0) >= 90 ? '#3ee9b3' : (k.observationClosureAllRate || 0) >= 70 ? '#f8c93a' : '#ff5570'} copy={`${k.observationCompleted} completed, ${k.observationPending} pending and ${k.observationUnclassified} unclassified out of ${k.observationReported} reported.`} setTip={setTip} rows={[["All-report closure", `${fixed(k.observationClosureAllRate, 1)}%`], ["Classified-only closure", `${fixed(k.observationClosureClassifiedRate, 1)}%`]]} /></div></Panel><Panel title="Leading Indicators" badge={`${compactNumber(k.observationReported)} observations`} badgeColor="#20d8d2" span2 setTip={setTip}><div style={{ height: '100%', display: 'grid', gridTemplateColumns: '1.15fr 1fr', gap: 10 }}><NearMissTrend rows={model.nearMissMonthly} setTip={setTip} onSelect={(title, records) => openDrill(title, records)} /><DualTrend primary={model.trainingMonthly} secondary={model.trainingMonthly} primaryKey="sessions" secondaryKey="participants" primaryLabel="Sessions" secondaryLabel="Participants" primaryColor="#79e76b" secondaryColor="#a970ff" setTip={setTip} onSelect={(title, records) => openDrill(`Training · ${title}`, records)} /></div></Panel><Panel title="Cost & Exposure" badge={formatMoney(k.medicalCost, true)} badgeColor="#45c8ff" setTip={setTip} rows={[["Rate scope", model.rateScope.scope], ["Rate available", model.rateScope.available ? 'Yes' : 'No'], ["Medical allocation", `${fixed(k.medicalAllocationRate, 1)}%`]]}><DualTrend primary={model.monthlyWorkingHours} secondary={model.monthlyLostHours} primaryLabel="Work hours" secondaryLabel="Lost hours" primaryColor="#45c8ff" secondaryColor="#f8c93a" primaryFormatter={compactNumber} secondaryFormatter={(value) => fixed(value, 2)} setTip={setTip} onSelect={(title, records) => openDrill(`Exposure · ${title}`, records)} /></Panel><Panel title="Executive Attention" badge={k.decisionStatus.label} badgeColor={k.decisionStatus.color} setTip={setTip}><Alerts items={model.alerts} setTip={setTip} onSelect={(title, records) => openDrill(title, records)} /></Panel></div>;
}

function IncidentView({ model, setTip, openDrill }) {
  const departments = model.departmentSummary.slice(0, 7).map((row) => row.name);
  return <div className="hse-v3-view"><Panel title="Department Injury Mix & Standard 5×5 Risk Matrix" badge={`${model.kpis.totalCases} cases`} badgeColor="#20d8d2" span2 setTip={setTip} rows={[["Risk bands", "Low 1–4 · Medium 5–9 · High 10–16 · Critical 17–25"], ["Legacy label mismatches", model.riskMismatchRecords.length]]}><div style={{ height: '100%', display: 'grid', gridTemplateColumns: '1.15fr 1fr', gap: 12 }}><StackedDepartments rows={model.departmentSummary} setTip={setTip} onSelect={(title, records) => openDrill(title, records)} /><RiskMatrix cells={model.riskMatrix} setTip={setTip} onSelect={(title, records) => openDrill(title, records)} /></div></Panel><Panel title="Root Cause Pareto (80/20)" badge={model.rootCausePareto[0]?.name || 'No data'} badgeColor="#a970ff" span2 setTip={setTip}><ParetoChart data={model.rootCausePareto} setTip={setTip} onSelect={(title, records) => openDrill(title, records)} /></Panel><Panel title="Body-Part Injury Pareto" badge={model.bodyPartPareto[0]?.name || 'No data'} badgeColor="#5d8cff" setTip={setTip}><BarList data={model.bodyPartPareto} color="#5d8cff" setTip={setTip} onSelect={(title, records) => openDrill(title, records)} /></Panel><Panel title="Machine / Line Hotspots" badge={model.machineHotspots[0]?.name || 'No data'} badgeColor="#ff8a42" setTip={setTip}><BarList data={model.machineHotspots} color="#ff8a42" setTip={setTip} onSelect={(title, records) => openDrill(title, records)} /></Panel><Panel title="Department × Month Heatmap" badge="Click cells" badgeColor="#ff5570" span2 setTip={setTip}><Heatmap cells={model.departmentMonthHeatmap} departments={departments} setTip={setTip} onSelect={(title, records) => openDrill(title, records)} /></Panel></div>;
}

function LeadingView({ model, setTip, openDrill }) {
  const k = model.kpis;
  return <div className="hse-v3-view"><Panel title="Near Miss / Unsafe Condition Trend" badge={`${compactNumber(k.observationReported)} reported`} badgeColor="#20d8d2" span2 setTip={setTip}><NearMissTrend rows={model.nearMissMonthly} setTip={setTip} onSelect={(title, records) => openDrill(title, records)} /></Panel><Panel title="Observation Closure & Reconciliation" badge={`${fixed(k.observationClosureAllRate, 1)}% all reports`} badgeColor={(k.observationClosureAllRate || 0) >= 90 ? '#3ee9b3' : '#f8c93a'} setTip={setTip}><Gauge value={k.observationClosureAllRate || 0} label="All-Report Closure" color={(k.observationClosureAllRate || 0) >= 90 ? '#3ee9b3' : (k.observationClosureAllRate || 0) >= 70 ? '#f8c93a' : '#ff5570'} copy={`${k.observationCompleted}/${k.observationReported} reports completed. Classified-only closure is ${fixed(k.observationClosureClassifiedRate, 1)}%; ${k.observationUnclassified} reports have no status.`} setTip={setTip} rows={[["Reported", k.observationReported], ["Completed", k.observationCompleted], ["Pending", k.observationPending], ["Unclassified", k.observationUnclassified], ["All-report closure", `${fixed(k.observationClosureAllRate, 1)}%`], ["Classified-only closure", `${fixed(k.observationClosureClassifiedRate, 1)}%`]]} /></Panel><Panel title="Training Executive Summary" badge={`${k.trainingSessions} sessions`} badgeColor="#79e76b" setTip={setTip}><div className="hse-v3-alerts"><div className="hse-v3-alert"><i style={{ background: '#79e76b' }} /><div><b>Training Hours</b><small>Delivered session duration</small></div><strong>{fixed(k.trainingHours, 1)}</strong></div><div className="hse-v3-alert"><i style={{ background: '#a970ff' }} /><div><b>Participants</b><small>Attendance count</small></div><strong>{compactNumber(k.trainingParticipants)}</strong></div><div className="hse-v3-alert"><i style={{ background: '#45c8ff' }} /><div><b>Training Man-hours</b><small>Hours × participants</small></div><strong>{fixed(k.trainingManHours, 1)}</strong></div><div className="hse-v3-alert"><i style={{ background: '#f8c93a' }} /><div><b>Data scope</b><small>Department attribution</small></div><strong>{model.filters.department === 'All Departments' ? 'Company' : (k.trainingSessions ? model.filters.department : 'N/A')}</strong></div></div></Panel><Panel title="Training Sessions & Participants" badge={`${fixed(k.trainingHours, 1)} hrs`} badgeColor="#79e76b" span2 setTip={setTip}><DualTrend primary={model.trainingMonthly} secondary={model.trainingMonthly} primaryKey="sessions" secondaryKey="participants" primaryLabel="Sessions" secondaryLabel="Participants" primaryColor="#79e76b" secondaryColor="#a970ff" setTip={setTip} onSelect={(title, records) => openDrill(`Training · ${title}`, records)} /></Panel><Panel title="Training Category Distribution" badge={model.trainingCategories[0]?.name || 'No data'} badgeColor="#a970ff" setTip={setTip}><BarList data={model.trainingCategories} color="#a970ff" setTip={setTip} onSelect={(title, records) => openDrill(title, records)} /></Panel><Panel title="Critical Topic Coverage" badge="Sessions by topic" badgeColor="#45c8ff" setTip={setTip}><BarList data={model.criticalTopics} color="#45c8ff" setTip={setTip} onSelect={(title, records) => openDrill(title, records)} /></Panel></div>;
}

function GovernanceView({ model, setTip, openDrill }) {
  const k = model.kpis;
  return <div className="hse-v3-view"><Panel title="Medical Cost Trend" badge={formatMoney(k.medicalCost, true)} badgeColor="#20d8d2" span2 setTip={setTip} rows={[["Company total", formatMoney(k.medicalCost)], ["Department allocated", formatMoney(k.medicalDepartmentAllocated)], ["Unallocated", formatMoney(k.medicalUnallocated)], ["Allocation coverage", `${fixed(k.medicalAllocationRate, 1)}%`]]}><Trend data={model.monthlyMedicalCostTrend} color="#20d8d2" formatter={(value) => formatMoney(value, true)} setTip={setTip} onSelect={(title, records) => openDrill(`Medical cost · ${title}`, records)} /></Panel><Panel title="Medical Cost by Department" badge={`${fixed(k.medicalAllocationRate, 1)}% allocated`} badgeColor={k.medicalUnallocated > 1 ? '#f8c93a' : '#3ee9b3'} setTip={setTip} rows={[["Allocated", formatMoney(k.medicalDepartmentAllocated)], ["Unallocated", formatMoney(k.medicalUnallocated)]]}><BarList data={model.medicalByDepartment} color="#45c8ff" formatter={(value) => formatMoney(value, true)} setTip={setTip} onSelect={(title, records) => openDrill(title, records)} /></Panel><Panel title="Work Hours vs Lost Hours" badge={`${fixed(k.lostHours, 2)} lost hrs`} badgeColor="#f8c93a" setTip={setTip} rows={[["Rate scope", model.rateScope.scope], ["Rate available", model.rateScope.available ? 'Yes' : 'No'], ["Reason", model.rateScope.reason]]}><DualTrend primary={model.monthlyWorkingHours} secondary={model.monthlyLostHours} primaryLabel="Work hours" secondaryLabel="Lost hours" primaryColor="#45c8ff" secondaryColor="#f8c93a" primaryFormatter={compactNumber} secondaryFormatter={(value) => fixed(value, 2)} setTip={setTip} onSelect={(title, records) => openDrill(title, records)} /></Panel><Panel title="Incident CAPA Governance" badge={`${k.openCapa} open`} badgeColor={k.openCapa ? '#ff5570' : '#3ee9b3'} setTip={setTip}><div className="hse-v3-alerts"><div className="hse-v3-alert"><i style={{ background: '#ff5570' }} /><div><b>Open Incident CAPA</b><small>Near-miss monthly summaries excluded</small></div><strong>{k.openCapa}</strong></div><div className="hse-v3-alert"><i style={{ background: '#3ee9b3' }} /><div><b>Closed Incident CAPA</b><small>Completed or verified</small></div><strong>{k.closedCapa}</strong></div><div className="hse-v3-alert"><i style={{ background: '#f8c93a' }} /><div><b>Target-Date Coverage</b><small>Needed for overdue control</small></div><strong>{fixed(k.targetDateCoverage, 0)}%</strong></div><div className="hse-v3-alert"><i style={{ background: '#a970ff' }} /><div><b>Observation Pending</b><small>Separate leading-indicator actions</small></div><strong>{k.observationPending}</strong></div></div></Panel><Panel title="Historical TF / TS" badge="2017–2026" badgeColor="#a970ff" setTip={setTip}><HistoryChart rows={model.historicalSafety} setTip={setTip} onSelect={(title, records) => openDrill(title, records)} /></Panel><Panel title="Management Targets" badge={model.targets.configured ? String(model.targets.year) : 'Not set'} badgeColor={model.targets.configured ? '#3ee9b3' : '#f8c93a'} setTip={setTip}><TargetPanel model={model} setTip={setTip} /></Panel><Panel title="Data Quality & Reconciliation" badge={`${fixed(model.dataQuality.score, 0)}%`} badgeColor={model.dataQuality.color} setTip={setTip}><QualityPanel quality={model.dataQuality} setTip={setTip} onSelect={(title, records) => openDrill(title, records)} /></Panel></div>;
}

function FooterMetric({ label, value, color, rows, setTip, onClick }) {
  return <Hover className="hse-v3-glass hse-v3-footer-item" style={{ '--accent': color }} title={label} rows={rows || [['Value', value]]} note="Executive summary metric for the selected filters." setTip={setTip} onClick={onClick}><span>{label}</span><b>{value}</b></Hover>;
}

function downloadSummary(model) {
  const payload = {
    generatedAt: new Date().toISOString(),
    filters: model.filters,
    coverage: model.coverage,
    rateScope: model.rateScope,
    targets: model.targets,
    targetStatus: model.targetStatus,
    kpis: model.kpis,
    dataQuality: model.dataQuality,
    alerts: model.alerts.map(({ records, ...item }) => ({ ...item, recordCount: records?.length || 0 })),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `HSE_Executive_Summary_${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function DisplayHSEInner({ db, presentationMode, onTogglePresentation, onNavigate }) {
  const database = db && typeof db === 'object' ? db : readDbFallback();
  const options = useMemo(() => getHSEFilterOptions(database), [database]);
  const [year, setYear] = useState(() => String(options.years[0] || new Date().getFullYear()));
  const [period, setPeriod] = useState('YTD');
  const [department, setDepartment] = useState('All Departments');
  const [view, setView] = useState('executive');
  const [tip, setTip] = useState(null);
  const [drill, setDrill] = useState(null);
  const [autoRotate, setAutoRotate] = useState(false);
  const [seconds, setSeconds] = useState(18);
  const now = useClock();
  const model = useMemo(() => buildHSEExecutiveModel(database, { year, period, department }), [database, year, period, department]);

  const openDrill = (title, records) => setDrill({ title, records: Array.isArray(records) ? records : [] });
  const changeView = (next) => { setView(next); setSeconds(18); setTip(null); };

  useEffect(() => {
    if (!autoRotate || !presentationMode) { setSeconds(18); return undefined; }
    const id = setInterval(() => {
      setSeconds((current) => {
        if (current <= 1) {
          setView((active) => VIEW_ORDER[(VIEW_ORDER.indexOf(active) + 1) % VIEW_ORDER.length]);
          return 18;
        }
        return current - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [autoRotate, presentationMode]);

  useEffect(() => {
    const handle = (event) => {
      const tag = event.target?.tagName?.toLowerCase();
      if (['input', 'textarea', 'select'].includes(tag) || event.target?.isContentEditable) return;
      if (drill && event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        setDrill(null);
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        changeView(VIEW_ORDER[(VIEW_ORDER.indexOf(view) + 1) % VIEW_ORDER.length]);
      } else if (event.key === 'ArrowLeft' && !event.altKey) {
        event.preventDefault();
        changeView(VIEW_ORDER[(VIEW_ORDER.indexOf(view) - 1 + VIEW_ORDER.length) % VIEW_ORDER.length]);
      } else if (event.code === 'Space' && presentationMode) {
        event.preventDefault();
        setAutoRotate((value) => !value);
      } else if (!event.ctrlKey && ['1','2','3','4'].includes(event.key)) {
        event.preventDefault();
        changeView(VIEW_ORDER[Number(event.key) - 1]);
      }
    };
    window.addEventListener('keydown', handle, true);
    return () => window.removeEventListener('keydown', handle, true);
  }, [drill, view, presentationMode]);

  const topDept = model.departmentSummary[0];
  const rateText = model.kpis.trir == null ? 'N/A' : fixed(model.kpis.trir, 2);
  const ltiRateText = model.kpis.ltifr == null ? 'N/A' : fixed(model.kpis.ltifr, 2);
  const closureText = model.kpis.observationClosureAllRate == null ? 'N/A' : `${fixed(model.kpis.observationClosureAllRate, 1)}%`;

  return <main className={`hse-v3 ${presentationMode ? 'is-presenting' : ''}`}><style>{CSS}</style><header className="hse-v3-header"><div className="hse-v3-glass hse-v3-brand"><span className="hse-v3-logo"><img src={LOGO} alt="LAUGFS Rubber" /></span><div style={{ minWidth: 0 }}><h1 className="hse-v3-title">HSE <b>EXECUTIVE</b> COMMAND CENTER</h1><span className="hse-v3-company">LAUGFS Corporation (Rubber) Limited</span><span className="hse-v3-site">Factory: Miriswaththa, Millewa, Horana, Sri Lanka · V0.3.2</span><span className="hse-v3-context">{model.coverage.summary}</span></div></div><div className="hse-v3-glass hse-v3-clock"><strong>{now.toLocaleDateString([], { day: '2-digit', month: 'short', year: 'numeric' })}</strong><b>{now.toLocaleTimeString()}</b><small><span>{presentationMode ? 'Live presentation' : 'Management dashboard'} · {period}</span><span>{model.coverage.periodLabel.replace(/^YTD\s*/i, '')}</span></small></div><div className="hse-v3-glass hse-v3-filters"><label><span>Year</span><select value={year} onChange={(event) => setYear(event.target.value)}><option value="All">All</option>{options.years.map((item) => <option key={item} value={item}>{item}</option>)}</select></label><label><span>Period</span><select value={period} onChange={(event) => setPeriod(event.target.value)}>{options.periods.map((item) => <option key={item}>{item}</option>)}</select></label><label><span>Department</span><select value={department} onChange={(event) => setDepartment(event.target.value)}><option>All Departments</option>{options.departments.map((item) => <option key={item}>{item}</option>)}</select></label></div></header><div className="hse-v3-toolbar"><div className="hse-v3-tabs">{VIEW_ORDER.map((item, index) => <button key={item} className={`hse-v3-tab ${view === item ? 'active' : ''}`} onClick={() => changeView(item)}>{index + 1}. {VIEW_LABELS[item]}</button>)}</div><div className="hse-v3-actions"><button className={`hse-v3-action ${autoRotate ? 'on' : ''}`} onClick={() => setAutoRotate((value) => !value)} title="Space toggles auto rotation in presentation mode">Auto {autoRotate && presentationMode ? `${seconds}s` : 'Off'}</button><button className="hse-v3-action" onClick={() => onNavigate?.('data-completion')}>Complete Data</button><button className="hse-v3-action" onClick={() => downloadSummary(model)}>Export Decision Pack</button><button className="hse-v3-action" onClick={() => window.print()}>Print / PDF</button>{onTogglePresentation && <button className="hse-v3-action primary" onClick={onTogglePresentation}>{presentationMode ? 'Exit Esc' : 'Full Screen Ctrl+F'}</button>}</div></div><section className="hse-v3-kpis"><Kpi label="Total Cases" value={model.kpis.totalCases} sub={`${model.kpis.firstAid} FA · ${model.kpis.medical} MTC`} color="#20d8d2" setTip={setTip} rows={[["Total cases", model.kpis.totalCases], ["First Aid", model.kpis.firstAid], ["Medical Treatment", model.kpis.medical], ["Recordable", model.kpis.recordable], ["Period", model.coverage.periodLabel]]} onClick={() => openDrill('All accident cases', model.source.accidents)} /><Kpi label="Recordable / TRIR" value={`${model.kpis.recordable} / ${rateText}`} sub={model.rateScope.available ? `${model.rateScope.scope} / 1M hrs` : 'N/A · exposure hours missing'} color="#a970ff" setTip={setTip} rows={[["Recordable cases", model.kpis.recordable], ["TRIR / 1M hrs", rateText], ["Rate scope", model.rateScope.scope], ["Reason", model.rateScope.reason]]} /><Kpi label="Approved LTI / LTIFR" value={`${model.kpis.ltiCases} / ${ltiRateText}`} sub="Explicit LTI classification only" color="#f8c93a" setTip={setTip} rows={[["Approved LTI cases", model.kpis.ltiCases], ["LTIFR / 1M hrs", ltiRateText], ["Lost hours (separate)", fixed(model.kpis.lostHours, 2)]]} /><Kpi label="Lost Hours" value={fixed(model.kpis.lostHours, 2)} sub={`Lost-hour rate ${model.kpis.lostHourRate == null ? 'N/A' : fixed(model.kpis.lostHourRate, 2)}`} color="#ff8a42" setTip={setTip} rows={[["Lost hours", fixed(model.kpis.lostHours, 2)], ["Lost-hour rate / 1M", model.kpis.lostHourRate == null ? 'N/A' : fixed(model.kpis.lostHourRate, 2)], ["Not used to infer LTI", 'Yes']]} /><Kpi label="Observations" value={compactNumber(model.kpis.observationReported)} sub={`${model.kpis.observationPending} pending · ${model.kpis.observationUnclassified} unclassified`} color="#20d8d2" setTip={setTip} onClick={() => openDrill('Near miss / unsafe summaries', model.source.nearMiss)} /><Kpi label="Open Incident CAPA" value={model.kpis.openCapa} sub={`${model.kpis.closedCapa} closed · ${fixed(model.kpis.targetDateCoverage, 0)}% due dates`} color={model.kpis.openCapa ? '#ff5570' : '#3ee9b3'} setTip={setTip} rows={[["Open incident CAPA", model.kpis.openCapa], ["Observation pending", model.kpis.observationPending], ["Monthly observation summary rows excluded", model.kpis.observationSummaryActions]]} onClick={() => openDrill('Incident corrective actions', model.source.incidentCapa)} /><Kpi label="Medical Cost" value={formatMoney(model.kpis.medicalCost, true)} sub={`${fixed(model.kpis.medicalAllocationRate, 1)}% department allocated`} color="#45c8ff" setTip={setTip} rows={[["Company total", formatMoney(model.kpis.medicalCost)], ["Department allocated", formatMoney(model.kpis.medicalDepartmentAllocated)], ["Unallocated", formatMoney(model.kpis.medicalUnallocated)], ["Allocation source", model.kpis.medicalAllocationSource || "Not available"]]} /><Kpi label="Decision Status" value={model.kpis.decisionStatus.label} sub={`Internal control ${Math.round(model.kpis.internalControlScore)}/100`} color={model.kpis.decisionStatus.color} setTip={setTip} rows={[["Decision status", model.kpis.decisionStatus.label], ["Internal control index", `${Math.round(model.kpis.internalControlScore)}/100`], ["External certification score", 'No'], ["Top hotspot", topDept?.name || 'No data']]} /></section>{view === 'executive' && <ExecutiveView model={model} setTip={setTip} openDrill={openDrill} />}{view === 'incidents' && <IncidentView model={model} setTip={setTip} openDrill={openDrill} />}{view === 'leading' && <LeadingView model={model} setTip={setTip} openDrill={openDrill} />}{view === 'governance' && <GovernanceView model={model} setTip={setTip} openDrill={openDrill} />}<footer className="hse-v3-footer"><FooterMetric label="All Incident Rate / 1M" value={model.kpis.allIncidentRate == null ? 'N/A' : fixed(model.kpis.allIncidentRate, 2)} color="#ff5570" setTip={setTip} rows={[["Rate", model.kpis.allIncidentRate == null ? 'N/A' : fixed(model.kpis.allIncidentRate, 2)], ["Scope", model.rateScope.scope], ["Reason", model.rateScope.reason]]} /><FooterMetric label="Working Hours" value={model.rateScope.available ? compactNumber(model.kpis.workingHours) : 'N/A'} color="#45c8ff" setTip={setTip} /><FooterMetric label="Training Sessions" value={model.kpis.trainingSessions} color="#79e76b" setTip={setTip} onClick={() => openDrill('Training sessions', model.source.trainings)} /><FooterMetric label="Training Man-hours" value={fixed(model.kpis.trainingManHours, 1)} color="#79e76b" setTip={setTip} /><FooterMetric label="Observation Closure" value={closureText} color="#20d8d2" setTip={setTip} rows={[["All-report closure", closureText], ["Classified-only closure", `${fixed(model.kpis.observationClosureClassifiedRate, 1)}%`], ["Unclassified", model.kpis.observationUnclassified]]} /><FooterMetric label="Top Root Cause" value={(model.rootCausePareto[0]?.name || 'No data').replace('Employee Negligence (Unsafe Act)', 'Unsafe Act – Employee').replace('Employee Negligence (Not wearing PPEs)', 'PPE Non-compliance')} color="#a970ff" setTip={setTip} /><FooterMetric label="Data Completeness" value={`${fixed(model.dataQuality.score, 0)}%`} color={model.dataQuality.color} setTip={setTip} onClick={() => openDrill('Data-quality issues', model.dataQuality.issues)} /><FooterMetric label="Data Period / Keyboard" value={`${model.coverage.periodLabel} · ← →`} color="#f8c93a" setTip={setTip} rows={[["Data period", model.coverage.periodLabel], ["Current view", VIEW_LABELS[view]], ["Keys", '1–4 views · ← → switch · Space auto']]} /></footer><TooltipLayer tip={tip} /><DrillModal drill={drill} onClose={() => setDrill(null)} /></main>;

}

export default function DisplayHSE(props) {
  try {
    return <DisplayHSEInner {...props} />;
  } catch (error) {
    console.error('HSE V0.3 command center fallback:', error);
    return <main className="hse-v3"><style>{CSS}</style><div className="hse-v3-glass" style={{ padding: 24 }}><h1 style={{ color: '#20d8d2' }}>HSE EXECUTIVE COMMAND CENTER</h1><p>The dashboard entered safe mode. Open DevTools Console for the detailed error.</p></div></main>;
  }
}

export { DisplayHSEInner as DisplayHSE };
