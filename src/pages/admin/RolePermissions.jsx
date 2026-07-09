import { useState, useEffect } from 'react';
import { ALL_PAGES, AVAILABLE_ROLES, getRolePermissions, updateRolePermissions } from '../../services/permissionService';

export default function RolePermissions() {
  const [permissions, setPermissions] = useState({});
  const [message, setMessage] = useState('');
  
  useEffect(() => {
    setPermissions(getRolePermissions());
  }, []);

  const handleToggle = (role, pageId) => {
    setPermissions(prev => {
      const currentRolePerms = prev[role] || [];
      let newRolePerms;
      if (currentRolePerms.includes(pageId)) {
        newRolePerms = currentRolePerms.filter(id => id !== pageId);
      } else {
        newRolePerms = [...currentRolePerms, pageId];
      }
      return { ...prev, [role]: newRolePerms };
    });
    setMessage('');
  };

  const handleSave = () => {
    // Save for all roles
    Object.keys(permissions).forEach(role => {
      updateRolePermissions(role, permissions[role]);
    });
    setMessage('Permissions saved successfully. Changes apply on next login.');
  };

  // Admin always has all permissions, no need to show it in editor.
  const editableRoles = AVAILABLE_ROLES.filter(r => r !== 'Admin');

  return (
    <section className="page-shell">
      <div className="page-title-row">
        <div>
          <p className="eyebrow">Admin</p>
          <h1>Role Permissions</h1>
          <p>Configure which pages each role can access.</p>
        </div>
        <div className="title-actions">
          <button className="primary-btn" onClick={handleSave}>Save Permissions</button>
        </div>
      </div>
      
      {message && <div className="success-message">{message}</div>}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Page / Module</th>
              {editableRoles.map(role => (
                <th key={role} style={{textAlign: 'center'}}>{role}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ALL_PAGES.map(page => (
              <tr key={page.id}>
                <td>
                  <b>{page.label}</b>
                  <span style={{display: 'block', fontSize: '11px', color: 'var(--muted)'}}>{page.group}</span>
                </td>
                {editableRoles.map(role => {
                  const hasAccess = (permissions[role] || []).includes(page.id);
                  return (
                    <td key={role} style={{textAlign: 'center', verticalAlign: 'middle'}}>
                      <input 
                        type="checkbox" 
                        checked={hasAccess} 
                        onChange={() => handleToggle(role, page.id)} 
                        style={{width: '18px', height: '18px'}}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
