import { useMemo, useState, useEffect, useCallback } from 'react';
import AccidentEntry from './pages/AccidentEntry.jsx';
import TrainingEntry from './pages/TrainingEntry.jsx';
import ESGMetricsEntry from './pages/ESGMetricsEntry.jsx';
import SmartExcelImport from './pages/SmartExcelImport.jsx';
import AnalyticsHub from './pages/AnalyticsHub.jsx';
import HSEDashboard from './pages/HSEDashboard.jsx';
import ESGDashboard from './pages/ESGDashboard.jsx';
import RecordsPage from './pages/RecordsPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import UserManagement from './pages/admin/UserManagement.jsx';
import RolePermissions from './pages/admin/RolePermissions.jsx';
import CorrectiveActionEntry from './pages/CorrectiveActionEntry.jsx';
import NearMissEntry from './pages/NearMissEntry.jsx';
import WorkingHoursEntry from './pages/WorkingHoursEntry.jsx';
import MedicalExpenseEntry from './pages/MedicalExpenseEntry.jsx';
import DataCompletionCenter from './pages/DataCompletionCenter.jsx';
import AboutPage from './pages/AboutPage.jsx';
import DisplayHSE from './pages/display/DisplayHSE.jsx';
import DisplayESG from './pages/display/DisplayESG.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { getRecords, loadDb, seedExcelDataIntoDb } from './services/tempDb.js';
import { logout, initializeAdminUser } from './services/authService.js';
import { canAccessPage, initializeRolePermissions } from './services/permissionService.js';

const navGroups = [
  { title: 'Dashboards', items: [
    { id: 'analytics', label: 'Analytics Hub' },
    { id: 'hse-dashboard', label: 'HSE Dashboard' },
    { id: 'esg-dashboard', label: 'ESG Dashboard' }
  ]},
  { title: 'Display', items: [
    { id: 'display-hse', label: 'HSE' },
    { id: 'display-esg', label: 'ESG' }
  ]},
  { title: 'Data Entry', items: [
    { id: 'accident-entry', label: 'Accident Entry' },
    { id: 'training-entry', label: 'Training Entry' },
    { id: 'esg-entry', label: 'ESG Metrics Entry' },
    { id: 'smart-excel-import', label: 'Smart Excel Import' },
    { id: 'corrective-action-entry', label: 'Corrective Action Entry' },
    { id: 'near-miss-entry', label: 'Near Miss / Unsafe Entry' },
    { id: 'working-hours-entry', label: 'Working Hours Entry' },
    { id: 'medical-expense-entry', label: 'Medical Expense Entry' }
  ]},
  { title: 'Records', items: [
    { id: 'accident-records', label: 'Accident Records' },
    { id: 'training-records', label: 'Training Records' },
    { id: 'esg-records', label: 'ESG Records' },
    { id: 'corrective-action-records', label: 'Corrective Action Records' },
    { id: 'near-miss-records', label: 'Near Miss / Unsafe Records' },
    { id: 'working-hours-records', label: 'Working Hours Records' },
    { id: 'medical-expense-records', label: 'Medical Expense Records' }
  ]},
  { title: 'Admin', items: [
    { id: 'user-management', label: 'User Management' },
    { id: 'role-permissions', label: 'Role Permissions' },
    { id: 'data-completion', label: 'Data Completion Center' },
    { id: 'settings', label: 'Company Settings' }
  ]}
];

function isTypingTarget(event) {
  const tag = event.target?.tagName?.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' || event.target?.isContentEditable;
}

function statCount(name) {
  try { return (getRecords(name) || []).length; } catch { return 0; }
}

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [activePage, setActivePage] = useState('analytics');
  const [refreshKey, setRefreshKey] = useState(0);
  const [pageHistory, setPageHistory] = useState([]);
  const [presentationMode, setPresentationMode] = useState(false);

  useEffect(() => {
    initializeAdminUser();
    initializeRolePermissions();
    seedExcelDataIntoDb();
    logout();
    setCurrentUser(null);
    setActivePage('analytics');
    setPageHistory([]);
    setPresentationMode(false);
  }, []);

  const stats = useMemo(() => {
    refreshKey;
    const settings = loadDb()?.settings || {};
    return {
      accidents: statCount('accidents'),
      trainings: statCount('trainings'),
      esg: statCount('esgMetrics'),
      actions: statCount('correctiveActions'),
      appName: settings.companyName || 'LAUGFS Corporation (Rubber) Limited'
    };
  }, [refreshKey]);

  const filteredNavGroups = useMemo(() => {
    if (!currentUser) return [];
    return navGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          if (group.title === 'Admin') return currentUser.role === 'Admin';
          return currentUser.role === 'Admin' || canAccessPage(item.id, currentUser);
        })
      }))
      .filter((group) => group.items.length > 0);
  }, [currentUser]);

  const navigateTo = useCallback((pageId) => {
    if (!pageId) return;
    setActivePage((previous) => {
      if (previous && previous !== pageId) {
        setPageHistory((history) => {
          const last = history[history.length - 1];
          return last === previous ? history : [...history.slice(-30), previous];
        });
      }
      return pageId;
    });
  }, []);

  const goBack = useCallback(() => {
    setPageHistory((history) => {
      if (!history.length) return history;
      const previous = history[history.length - 1] || 'analytics';
      setActivePage(previous);
      return history.slice(0, -1);
    });
  }, []);

  const handleChanged = useCallback(() => setRefreshKey((key) => key + 1), []);

  const handleLogout = useCallback(() => {
    logout();
    setCurrentUser(null);
    setActivePage('analytics');
    setPageHistory([]);
    setPresentationMode(false);
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  }, []);

  const togglePresentationMode = useCallback(() => {
    setPresentationMode((enabled) => {
      const next = !enabled;
      if (next) document.documentElement.requestFullscreen?.().catch(() => {});
      else if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
      return next;
    });
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) setPresentationMode(false);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (!currentUser) return;
      const key = event.key?.toLowerCase();
      if (event.ctrlKey && key === 'f') {
        event.preventDefault();
        togglePresentationMode();
        return;
      }
      if (event.key === 'Escape' && (presentationMode || document.fullscreenElement)) {
        event.preventDefault();
        setPresentationMode(false);
        if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
        return;
      }
      if ((event.key === 'Backspace' && !isTypingTarget(event)) || (event.altKey && event.key === 'ArrowLeft')) {
        event.preventDefault();
        goBack();
        return;
      }
      if (event.ctrlKey && key === 'l') {
        event.preventDefault();
        handleLogout();
        return;
      }
      if (event.ctrlKey && ['1', '2', '3', '4', '5'].includes(event.key)) {
        event.preventDefault();
        const shortcutMap = { '1': 'analytics', '2': 'display-hse', '3': 'display-esg', '4': 'accident-entry', '5': 'esg-entry' };
        navigateTo(shortcutMap[event.key]);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentUser, presentationMode, togglePresentationMode, goBack, handleLogout, navigateTo]);

  useEffect(() => {
    if (currentUser && activePage && currentUser.role !== 'Admin' && !canAccessPage(activePage, currentUser)) {
      const firstPage = filteredNavGroups[0]?.items?.[0]?.id || 'analytics';
      setActivePage(firstPage);
    }
  }, [currentUser, activePage, filteredNavGroups]);

  if (!currentUser) {
    return <LoginPage onLoginSuccess={(user) => { setCurrentUser(user); setActivePage('analytics'); setPageHistory([]); setPresentationMode(false); }} />;
  }

  const dbSnapshot = loadDb();
  const isDisplayPage = activePage === 'display-hse' || activePage === 'display-esg';
  const pageMap = {
    analytics: <AnalyticsHub refreshKey={refreshKey} onNavigate={navigateTo} />,
    'hse-dashboard': <HSEDashboard refreshKey={refreshKey} />,
    'esg-dashboard': <ESGDashboard refreshKey={refreshKey} />,
    'accident-entry': <AccidentEntry onSaved={handleChanged} />,
    'training-entry': <TrainingEntry onSaved={handleChanged} />,
    'esg-entry': <ESGMetricsEntry onSaved={handleChanged} />,
    'smart-excel-import': <SmartExcelImport onChanged={handleChanged} />,
    'corrective-action-entry': <CorrectiveActionEntry onSaved={handleChanged} />,
    'near-miss-entry': <NearMissEntry onSaved={handleChanged} />,
    'working-hours-entry': <WorkingHoursEntry onSaved={handleChanged} />,
    'medical-expense-entry': <MedicalExpenseEntry onSaved={handleChanged} />,
    'accident-records': <RecordsPage tableName="accidents" refreshKey={refreshKey} onChanged={handleChanged} />,
    'training-records': <RecordsPage tableName="trainings" refreshKey={refreshKey} onChanged={handleChanged} />,
    'esg-records': <RecordsPage tableName="esgMetrics" refreshKey={refreshKey} onChanged={handleChanged} />,
    'corrective-action-records': <RecordsPage tableName="correctiveActions" refreshKey={refreshKey} onChanged={handleChanged} />,
    'near-miss-records': <RecordsPage tableName="nearMiss" refreshKey={refreshKey} onChanged={handleChanged} />,
    'working-hours-records': <RecordsPage tableName="workingHours" refreshKey={refreshKey} onChanged={handleChanged} />,
    'medical-expense-records': <RecordsPage tableName="medicalExpenses" refreshKey={refreshKey} onChanged={handleChanged} />,
    'display-hse': <DisplayHSE db={dbSnapshot} refreshKey={refreshKey} presentationMode={presentationMode} onTogglePresentation={togglePresentationMode} onNavigate={navigateTo} />,
    'display-esg': <DisplayESG db={dbSnapshot} refreshKey={refreshKey} presentationMode={presentationMode} onTogglePresentation={togglePresentationMode} />,
    'user-management': <UserManagement />,
    'role-permissions': <RolePermissions />,
    'data-completion': <DataCompletionCenter onChanged={handleChanged} onNavigate={navigateTo} />,
    'about': <AboutPage />,
    settings: <SettingsPage onChanged={handleChanged} />
  };

  return (
    <div className={`app-frame ${isDisplayPage ? 'display-page-active' : ''} ${presentationMode ? 'presentation-mode' : ''}`}>
      <aside className="sidebar">
        <div className="brand-block pro-brand-block">
          <div className="brand-mark pro-brand-logo">
            <img src="/assets/laugfs-rubber-logo.webp" alt="LAUGFS Rubber" />
          </div>

          <div className="pro-brand-copy">
            <span className="pro-brand-eyebrow">Factory Management System</span>

            <h2 className="pro-brand-company">
              <span>LAUGFS Corporation</span>
              <span>(Rubber) Limited</span>
            </h2>

            <p className="pro-brand-system">HSE &amp; ESG Management System</p>

            <div className="pro-brand-meta">
              <span>Miriswaththa Factory</span>
              <b>V0.3.3</b>
            </div>
          </div>
        </div>
        <nav>
          {filteredNavGroups.map((group) => (
            <div className="nav-group" key={group.title}>
              <p>{group.title}</p>
              {group.items.map((item) => <button key={item.id} className={`nav-item ${activePage === item.id ? 'active' : ''}`} onClick={() => navigateTo(item.id)}><span>{item.label}</span></button>)}
            </div>
          ))}
        </nav>
        <div
          className="sidebar-about-section"
          style={{
            padding: '8px 12px 0',
            borderTop: '1px solid rgba(148,163,184,.15)'
          }}
        >
          <button
            className={`nav-item ${activePage === 'about' ? 'active' : ''}`}
            onClick={() => navigateTo('about')}
            style={{ width: '100%' }}
          >
            <span>About</span>
          </button>
        </div>
        <div className="sidebar-user-panel">
          <span className="sidebar-app-version">HSE V0.3.3</span>
          <div className="sidebar-user-name">{currentUser?.fullName || currentUser?.username || 'User'}</div>
          <div className="sidebar-user-role">{currentUser?.role?.name || currentUser?.role || 'Viewer'}</div>
          <button className="sidebar-logout-btn" onClick={handleLogout}>Logout</button>
          <small>Ctrl+F fullscreen · Esc exit · Backspace back</small>
        </div>
      </aside>
      <main className={`main-panel ${isDisplayPage ? 'display-main-panel' : ''}`}>
        {isDisplayPage && <button className="display-fullscreen-btn" onClick={togglePresentationMode}>{presentationMode ? 'Exit (Esc)' : 'Full Screen Ctrl+F'}</button>}
        <ErrorBoundary pageName={activePage} onBack={() => navigateTo('analytics')}>
          {pageMap[activePage] || <div className="page-shell"><h2>Page Not Found</h2></div>}
        </ErrorBoundary>
      </main>
    </div>
  );
}
