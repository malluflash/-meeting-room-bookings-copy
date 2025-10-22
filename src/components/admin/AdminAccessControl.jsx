import { useState, useEffect } from 'react';
import { getAllUsers, updateAdminAccess } from '../../services/firebase';
import { FaUserPlus, FaUserMinus, FaShieldAlt, FaEnvelope, FaCalendar } from 'react-icons/fa';

const AdminAccessControl = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('all');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const allUsers = await getAllUsers();
      setUsers(allUsers);
    } catch (err) {
      setError('Failed to fetch users');
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddAdmin = async (email = null) => {
    const targetEmail = email || newAdminEmail;
    
    if (!targetEmail.trim()) {
      setError('Please enter an email address');
      return;
    }

    if (!targetEmail.endsWith('@laundryheap.com')) {
      setError('Only @laundryheap.com email addresses are allowed');
      return;
    }

    try {
      console.log('Attempting to grant admin access to:', targetEmail);
      await updateAdminAccess(targetEmail, true);
      setSuccess(`Admin access granted to ${targetEmail}`);
      if (!email) {
        setNewAdminEmail('');
      }
      await fetchUsers();
    } catch (err) {
      console.error('Error adding admin:', err);
      setError(`Failed to add admin access: ${err.message}`);
    }
  };

  const handleRemoveAdmin = async (email) => {
    if (!window.confirm(`Are you sure you want to remove admin access from ${email}?`)) {
      return;
    }

    try {
      console.log('Attempting to remove admin access from:', email);
      await updateAdminAccess(email, false);
      setSuccess(`Admin access removed from ${email}`);
      await fetchUsers();
    } catch (err) {
      console.error('Error removing admin:', err);
      setError(`Failed to remove admin access: ${err.message}`);
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = filterRole === 'all' || 
                       (filterRole === 'admin' && user.isAdmin) ||
                       (filterRole === 'user' && !user.isAdmin);
    
    return matchesSearch && matchesRole;
  });

  const formatDate = (dateValue) => {
    if (!dateValue) return 'Never';
    
    let date;
    
    // Handle Firestore timestamp
    if (dateValue && typeof dateValue.toDate === 'function') {
      date = dateValue.toDate();
    }
    // Handle string date
    else if (typeof dateValue === 'string') {
      date = new Date(dateValue);
    }
    // Handle Date object
    else if (dateValue instanceof Date) {
      date = dateValue;
    }
    // Handle timestamp number
    else if (typeof dateValue === 'number') {
      date = new Date(dateValue);
    }
    else {
      return 'Never';
    }
    
    // Check if date is valid
    if (isNaN(date.getTime())) {
      return 'Never';
    }
    
    const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return date.toLocaleDateString('en-US', options);
  };

  if (loading) {
    return <div>Loading users...</div>;
  }

  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <h2 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '20px' }}>
          Access Control
        </h2>
        
        {/* Add Admin Section */}
        <div style={{
          backgroundColor: 'white',
          padding: '20px',
          borderRadius: '8px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          marginBottom: '20px'
        }}>
          <h3 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '15px' }}>
            <FaUserPlus style={{ marginRight: '8px' }} />
            Add Admin Access
          </h3>
          
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <input
              type="email"
              placeholder="Enter email address (@laundryheap.com)"
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
              style={{
                flex: 1,
                padding: '10px 12px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                fontSize: '14px'
              }}
            />
            <button
              onClick={handleAddAdmin}
              style={{
                padding: '10px 20px',
                backgroundColor: '#28a745',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '500'
              }}
            >
              Grant Admin Access
            </button>
          </div>
        </div>

        {/* Messages */}
        {error && (
          <div style={{
            padding: '12px',
            backgroundColor: '#f8d7da',
            color: '#721c24',
            borderRadius: '4px',
            marginBottom: '20px'
          }}>
            {error}
          </div>
        )}

        {success && (
          <div style={{
            padding: '12px',
            backgroundColor: '#d4edda',
            color: '#155724',
            borderRadius: '4px',
            marginBottom: '20px'
          }}>
            {success}
          </div>
        )}

        {/* Filters */}
        <div style={{ 
          display: 'flex', 
          gap: '15px', 
          flexWrap: 'wrap',
          marginBottom: '20px',
          padding: '15px',
          backgroundColor: '#f8f9fa',
          borderRadius: '8px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FaEnvelope />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                padding: '8px 12px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                fontSize: '14px',
                minWidth: '250px'
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FaShieldAlt />
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              style={{
                padding: '8px 12px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                fontSize: '14px'
              }}
            >
              <option value="all">All Users</option>
              <option value="admin">Admins Only</option>
              <option value="user">Regular Users</option>
            </select>
          </div>

          <button
            onClick={() => {
              setSearchTerm('');
              setFilterRole('all');
            }}
            style={{
              padding: '8px 16px',
              backgroundColor: '#6c757d',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            Clear Filters
          </button>
        </div>

        <div style={{ marginBottom: '10px' }}>
          <strong>Total Users: {filteredUsers.length}</strong>
        </div>
      </div>

      {/* Users Table */}
      <div style={{ overflowX: 'auto' }}>
        <table style={{
          width: '100%',
          borderCollapse: 'collapse',
          backgroundColor: 'white',
          borderRadius: '8px',
          overflow: 'hidden',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <thead>
            <tr style={{ backgroundColor: '#f8f9fa' }}>
              <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>User</th>
              <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Role</th>
              <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Last Login</th>
              <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map(user => (
              <tr key={user.uid} style={{ borderBottom: '1px solid #f1f3f4' }}>
                <td style={{ padding: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {user.photoURL && (
                      <img 
                        src={user.photoURL} 
                        alt={user.name}
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '50%'
                        }}
                      />
                    )}
                    <div>
                      <div style={{ fontWeight: '500' }}>{user.name}</div>
                      <div style={{ fontSize: '12px', color: '#666' }}>{user.email}</div>
                    </div>
                  </div>
                </td>
                <td style={{ padding: '12px' }}>
                  <span style={{
                    padding: '4px 8px',
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontWeight: '500',
                    backgroundColor: user.isAdmin ? '#dc354520' : '#28a74520',
                    color: user.isAdmin ? '#dc3545' : '#28a745'
                  }}>
                    {user.isAdmin ? 'Admin' : 'User'}
                  </span>
                </td>
                <td style={{ padding: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <FaCalendar size={12} color="#666" />
                    <span style={{ fontSize: '12px', color: '#666' }}>
                      {formatDate(user.lastLogin)}
                    </span>
                  </div>
                </td>
                <td style={{ padding: '12px' }}>
                  {user.isAdmin ? (
                    <button
                      onClick={() => handleRemoveAdmin(user.email)}
                      style={{
                        padding: '6px 12px',
                        backgroundColor: '#dc3545',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <FaUserMinus size={12} />
                      Remove Admin
                    </button>
                  ) : (
                    <button
                      onClick={() => handleAddAdmin(user.email)}
                      style={{
                        padding: '6px 12px',
                        backgroundColor: '#28a745',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <FaUserPlus size={12} />
                      Make Admin
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Admin Guidelines */}
      <div style={{
        backgroundColor: '#e3f2fd',
        padding: '20px',
        borderRadius: '8px',
        marginTop: '30px'
      }}>
        <h3 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '15px', color: '#1565C0' }}>
          <FaShieldAlt style={{ marginRight: '8px' }} />
          Admin Guidelines
        </h3>
        <ul style={{ margin: 0, paddingLeft: '20px', color: '#1565C0' }}>
          <li>Only grant admin access to trusted team members</li>
          <li>Admins can view and edit all bookings</li>
          <li>Admins can access analytics and insights</li>
          <li>Admins can manage user access</li>
          <li>Regular users can only manage their own bookings</li>
        </ul>
      </div>
    </div>
  );
};

export default AdminAccessControl; 