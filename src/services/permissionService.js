import { getCurrentUser } from './authService.js';
import { loadDb, saveDb } from './tempDb.js';

export const ALL_PAGES = [
  { id: 'analytics', label: 'Analytics Hub', group: 'Dashboards' },
  { id: 'hse-dashboard', label: 'HSE Dashboard', group: 'Dashboards' },
  { id: 'esg-dashboard', label: 'ESG Dashboard', group: 'Dashboards' },
  { id: 'display-hse', label: 'Display - HSE', group: 'Display' },
  { id: 'display-esg', label: 'Display - ESG', group: 'Display' },
  { id: 'accident-entry', label: 'Accident Entry', group: 'Data Entry' },
  { id: 'training-entry', label: 'Training Entry', group: 'Data Entry' },
  { id: 'esg-entry', label: 'ESG Metrics Entry', group: 'Data Entry' },
  { id: 'corrective-action-entry', label: 'Corrective Action Entry', group: 'Data Entry' },
  { id: 'near-miss-entry', label: 'Near Miss / Unsafe Entry', group: 'Data Entry' },
  { id: 'working-hours-entry', label: 'Working Hours Entry', group: 'Data Entry' },
  { id: 'medical-expense-entry', label: 'Medical Expense Entry', group: 'Data Entry' },
  { id: 'accident-records', label: 'Accident Records', group: 'Records' },
  { id: 'training-records', label: 'Training Records', group: 'Records' },
  { id: 'esg-records', label: 'ESG Records', group: 'Records' },
  { id: 'corrective-action-records', label: 'Corrective Action Records', group: 'Records' },
  { id: 'near-miss-records', label: 'Near Miss / Unsafe Records', group: 'Records' },
  { id: 'working-hours-records', label: 'Working Hours Records', group: 'Records' },
  { id: 'medical-expense-records', label: 'Medical Expense Records', group: 'Records' }
];

export const AVAILABLE_ROLES = ['Admin', 'HSE Officer', 'ESG Officer', 'Manager', 'Viewer'];

const defaultRolePermissions = {
  'HSE Officer': ['analytics', 'hse-dashboard', 'display-hse', 'accident-entry', 'training-entry', 'corrective-action-entry', 'near-miss-entry', 'working-hours-entry', 'medical-expense-entry', 'accident-records', 'training-records', 'corrective-action-records', 'near-miss-records', 'working-hours-records', 'medical-expense-records'],
  'ESG Officer': ['analytics', 'esg-dashboard', 'display-esg', 'esg-entry', 'working-hours-entry', 'esg-records', 'working-hours-records'],
  Manager: ['analytics', 'hse-dashboard', 'esg-dashboard', 'display-hse', 'display-esg', 'accident-records', 'training-records', 'esg-records', 'corrective-action-records', 'near-miss-records', 'working-hours-records', 'medical-expense-records'],
  Viewer: ['display-hse', 'display-esg']
};

export function initializeRolePermissions() {
  const db = loadDb();
  db.rolePermissions = { ...defaultRolePermissions, ...(db.rolePermissions || {}) };
  saveDb(db);
}

export function canAccessPage(pageId, suppliedUser = null) {
  const user = suppliedUser || getCurrentUser();
  if (!user) return false;
  if (user.role === 'Admin') return true;
  const db = loadDb();
  const roleAllowed = db.rolePermissions?.[user.role] || [];
  const userAllowed = user.allowedPages || [];
  return roleAllowed.includes(pageId) || userAllowed.includes(pageId);
}

export function getUserAllowedPages(userId) {
  const db = loadDb();
  const user = (db.users || []).find((u) => u.id === userId);
  return user?.allowedPages || [];
}

export function updateUserAllowedPages(userId, pageIds) {
  const db = loadDb();
  const user = (db.users || []).find((u) => u.id === userId);
  if (user) {
    user.allowedPages = Array.isArray(pageIds) ? pageIds : [];
    saveDb(db);
  }
}

export function getRolePermissions() {
  const db = loadDb();
  return db.rolePermissions || {};
}

export function updateRolePermissions(role, pageIds) {
  const db = loadDb();
  if (!db.rolePermissions) db.rolePermissions = {};
  db.rolePermissions[role] = Array.isArray(pageIds) ? pageIds : [];
  saveDb(db);
}
