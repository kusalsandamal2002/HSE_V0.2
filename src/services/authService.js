import { getRecords, saveRecord, loadDb, saveDb } from './tempDb';

// Simple synchronous hash function for local desktop usage (Not for production internet apps)
export function hashPassword(password) {
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return hash.toString();
}

export function initializeAdminUser() {
  const users = getRecords('users');
  if (users.length === 0) {
    const adminUser = {
      id: 'usr_admin',
      fullName: 'System Administrator',
      username: 'admin',
      passwordHash: hashPassword('2022t01320'),
      role: 'Admin',
      department: 'HSE',
      status: 'Active',
      allowedPages: [], // Admin has access to all pages by default in permission service
      createdAt: new Date().toISOString()
    };
    saveRecord('users', adminUser);
  } else if (!users.find(u => u.username === 'admin')) {
    const adminUser = {
      id: 'usr_admin',
      fullName: 'System Administrator',
      username: 'admin',
      passwordHash: hashPassword('2022t01320'),
      role: 'Admin',
      department: 'HSE',
      status: 'Active',
      allowedPages: [],
      createdAt: new Date().toISOString()
    };
    saveRecord('users', adminUser);
  }
}

export function login(username, password) {
  const users = getRecords('users');
  const user = users.find(u => u.username === username);
  if (user && user.status === 'Active' && user.passwordHash === hashPassword(password)) {
    const db = loadDb();
    db.currentUser = { id: user.id, username: user.username, role: user.role, fullName: user.fullName, allowedPages: user.allowedPages };
    user.lastLogin = new Date().toISOString();
    
    // update user record
    const index = db.users.findIndex(u => u.id === user.id);
    if(index >= 0) db.users[index] = user;
    
    saveDb(db);
    return { success: true, user: db.currentUser };
  }
  return { success: false, message: 'Invalid username or password, or account inactive.' };
}

export function logout() {
  const db = loadDb();
  db.currentUser = null;
  saveDb(db);
}

export function getCurrentUser() {
  const db = loadDb();
  return db.currentUser || null;
}

export function resetUserPassword(userId, newPassword) {
  const db = loadDb();
  const index = db.users.findIndex(u => u.id === userId);
  if (index >= 0) {
    db.users[index].passwordHash = hashPassword(newPassword);
    saveDb(db);
    return true;
  }
  return false;
}
