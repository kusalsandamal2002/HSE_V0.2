import { useState, useEffect } from 'react';
import { getRecords, saveRecord, loadDb, saveDb } from '../../services/tempDb';
import { hashPassword, resetUserPassword } from '../../services/authService';
import { AVAILABLE_ROLES } from '../../services/permissionService';

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [currentUser, setCurrentUser] = useState({});
  const [message, setMessage] = useState('');

  const refreshUsers = () => {
    setUsers(getRecords('users') || []);
  };

  useEffect(() => {
    refreshUsers();
  }, []);

  const handleEdit = (user) => {
    setCurrentUser(user);
    setIsEditing(true);
    setMessage('');
  };

  const handleNew = () => {
    setCurrentUser({
      username: '',
      fullName: '',
      role: 'Viewer',
      department: '',
      status: 'Active',
      password: ''
    });
    setIsEditing(true);
    setMessage('');
  };

  const handleSave = () => {
    if (!currentUser.username || !currentUser.fullName || (!currentUser.id && !currentUser.password)) {
      setMessage('Please fill required fields.');
      return;
    }

    const recordToSave = { ...currentUser };
    if (!recordToSave.id && recordToSave.password) {
      recordToSave.passwordHash = hashPassword(recordToSave.password);
    }
    delete recordToSave.password;

    saveRecord('users', recordToSave);
    refreshUsers();
    setIsEditing(false);
    setMessage('User saved successfully.');
  };

  const handleResetPassword = (userId) => {
    const newPwd = prompt("Enter new password for this user:");
    if (newPwd) {
      resetUserPassword(userId, newPwd);
      setMessage('Password reset successfully.');
    }
  };

  const toggleStatus = (user) => {
    const updated = { ...user, status: user.status === 'Active' ? 'Inactive' : 'Active' };
    saveRecord('users', updated);
    refreshUsers();
  };

  if (isEditing) {
    return (
      <section className="page-shell">
        <div className="page-title-row">
          <div>
            <p className="eyebrow">Admin / User Management</p>
            <h1>{currentUser.id ? 'Edit User' : 'New User'}</h1>
          </div>
          <div className="title-actions">
            <button className="secondary-btn" onClick={() => setIsEditing(false)}>Cancel</button>
            <button className="primary-btn" onClick={handleSave}>Save User</button>
          </div>
        </div>
        {message && <div className="validation-panel">{message}</div>}
        <div className="form-section">
          <div className="form-grid">
            <label className="field">
              <span>Username <span className="required">*</span></span>
              <input value={currentUser.username || ''} onChange={e => setCurrentUser({...currentUser, username: e.target.value})} disabled={!!currentUser.id} />
            </label>
            <label className="field">
              <span>Full Name <span className="required">*</span></span>
              <input value={currentUser.fullName || ''} onChange={e => setCurrentUser({...currentUser, fullName: e.target.value})} />
            </label>
            {!currentUser.id && (
              <label className="field">
                <span>Password <span className="required">*</span></span>
                <input type="password" value={currentUser.password || ''} onChange={e => setCurrentUser({...currentUser, password: e.target.value})} />
              </label>
            )}
            <label className="field">
              <span>Role</span>
              <select value={currentUser.role || ''} onChange={e => setCurrentUser({...currentUser, role: e.target.value})}>
                {AVAILABLE_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Department</span>
              <input value={currentUser.department || ''} onChange={e => setCurrentUser({...currentUser, department: e.target.value})} />
            </label>
            <label className="field">
              <span>Status</span>
              <select value={currentUser.status || ''} onChange={e => setCurrentUser({...currentUser, status: e.target.value})}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </label>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="page-shell">
      <div className="page-title-row">
        <div>
          <p className="eyebrow">Admin</p>
          <h1>User Management</h1>
          <p>Manage system users, roles, and access.</p>
        </div>
        <div className="title-actions">
          <button className="primary-btn" onClick={handleNew}>+ New User</button>
        </div>
      </div>
      
      {message && <div className="success-message">{message}</div>}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Username</th>
              <th>Full Name</th>
              <th>Role</th>
              <th>Department</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id}>
                <td><b>{u.username}</b></td>
                <td>{u.fullName}</td>
                <td><span className="status-badge">{u.role}</span></td>
                <td>{u.department || '-'}</td>
                <td><span className={`status-badge ${u.status === 'Active' ? 'badge-completed' : 'badge-critical'}`}>{u.status}</span></td>
                <td>
                  <div className="table-actions">
                    <button className="tiny-btn" onClick={() => handleEdit(u)}>Edit</button>
                    <button className="tiny-btn" onClick={() => toggleStatus(u)}>{u.status === 'Active' ? 'Deactivate' : 'Activate'}</button>
                    <button className="tiny-btn danger" onClick={() => handleResetPassword(u.id)}>Reset Pwd</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
