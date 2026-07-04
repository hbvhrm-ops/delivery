import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { User, Shield, Bike, ArrowLeft, Loader2 } from 'lucide-react';

const LoginTerminal = () => {
  const [role, setRole] = useState(null); // 'customer', 'rider', 'admin'
  const [formData, setFormData] = useState({ phone_number: '', username: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleRoleSelect = (selectedRole) => {
    setRole(selectedRole);
    setError('');
    setFormData({ phone_number: '', username: '', password: '' });
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      let endpoint = '';
      let payload = {};

      if (role === 'customer') {
        endpoint = '/api/v1/auth/customer/login';
        payload = { phone_number: formData.phone_number };
      } else if (role === 'admin') {
        endpoint = '/api/v1/auth/admin/login';
        payload = { username: formData.username, password: formData.password };
      } else if (role === 'rider') {
        endpoint = '/api/v1/auth/rider/login';
        payload = { username: formData.username, password: formData.password };
      }

      const response = await axios.post(`http://localhost:3000${endpoint}`, payload);
      
      if (response.data.token) {
        localStorage.setItem(`${role}_token`, response.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.user));
        navigate(`/${role}`);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="terminal-layout">
      <div className="terminal-card glass-container animate-fade-in">
        <div className="terminal-header">
          <div className="terminal-logo">
            <svg viewBox="0 0 100 100" width="72" height="72" fill="none" stroke="#000" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ transform: 'translateY(2px)' }}>
              <path d="M 58 18 L 56 10 M 68 20 L 72 13 M 78 28 L 84 22" strokeWidth="4" />
              <path d="M 15 48 C 15 15, 85 15, 85 48" fill="#fff" />
              <circle cx="35" cy="32" r="1.5" fill="#000" stroke="none" />
              <circle cx="45" cy="28" r="1.5" fill="#000" stroke="none" />
              <circle cx="55" cy="28" r="1.5" fill="#000" stroke="none" />
              <circle cx="65" cy="34" r="1.5" fill="#000" stroke="none" />
              <circle cx="28" cy="40" r="1.5" fill="#000" stroke="none" />
              <circle cx="40" cy="38" r="1.5" fill="#000" stroke="none" />
              <circle cx="50" cy="36" r="1.5" fill="#000" stroke="none" />
              <circle cx="60" cy="40" r="1.5" fill="#000" stroke="none" />
              <circle cx="72" cy="42" r="1.5" fill="#000" stroke="none" />
              <path d="M 10 48 C 15 45, 85 45, 90 48 Z" fill="#fff" />
              <path d="M 40 48 L 50 60 L 60 48" fill="#fff" />
              <path d="M 18 52 Q 50 62, 82 52 L 80 62 Q 50 72, 20 62 Z" fill="#000" />
              <path d="M 16 62 Q 22 70, 28 62 T 40 62 T 52 62 T 64 62 T 76 62 Q 80 70, 84 62 Z" fill="#fff" strokeWidth="2" />
              <path d="M 18 68 Q 50 78, 82 68 L 80 78 Q 50 88, 20 78 Z" fill="#000" />
              <path d="M 22 78 C 22 95, 78 95, 78 78 Z" fill="#fff" />
            </svg>
          </div>
          <h2 className="terminal-title">Food Delivery</h2>
          <p className="terminal-subtitle">Access your terminal</p>
        </div>

        {error && (
          <div className="error-message animate-fade-in">
            {error}
          </div>
        )}

        {!role ? (
          <div className="role-selection" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <button 
              className="btn-primary" 
              style={{ background: 'rgba(255, 255, 255, 0.1)', color: 'var(--text-primary)', border: '1px solid var(--surface-border)', justifyContent: 'flex-start', padding: '1.25rem' }}
              onClick={() => handleRoleSelect('customer')}
            >
              <User size={24} style={{ color: 'var(--primary-color)' }} />
              <div style={{ textAlign: 'left', marginLeft: '1rem' }}>
                <div style={{ fontWeight: '600', fontSize: '1.1rem' }}>Customer</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Order food from your favorite restaurants</div>
              </div>
            </button>

            <button 
              className="btn-primary" 
              style={{ background: 'rgba(255, 255, 255, 0.1)', color: 'var(--text-primary)', border: '1px solid var(--surface-border)', justifyContent: 'flex-start', padding: '1.25rem' }}
              onClick={() => handleRoleSelect('rider')}
            >
              <Bike size={24} style={{ color: 'var(--primary-color)' }} />
              <div style={{ textAlign: 'left', marginLeft: '1rem' }}>
                <div style={{ fontWeight: '600', fontSize: '1.1rem' }}>Rider</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Manage your deliveries and earnings</div>
              </div>
            </button>

            <button 
              className="btn-primary" 
              style={{ background: 'rgba(255, 255, 255, 0.1)', color: 'var(--text-primary)', border: '1px solid var(--surface-border)', justifyContent: 'flex-start', padding: '1.25rem' }}
              onClick={() => handleRoleSelect('admin')}
            >
              <Shield size={24} style={{ color: 'var(--primary-color)' }} />
              <div style={{ textAlign: 'left', marginLeft: '1rem' }}>
                <div style={{ fontWeight: '600', fontSize: '1.1rem' }}>Admin</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Manage restaurants, menus, and orders</div>
              </div>
            </button>
          </div>
        ) : (
          <div className="login-form animate-fade-in">
            <button 
              onClick={() => setRole(null)} 
              style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', marginBottom: '1.5rem', fontSize: '0.9rem' }}
            >
              <ArrowLeft size={16} /> Back to roles
            </button>

            <form onSubmit={handleLogin}>
              {role === 'customer' ? (
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input
                    type="tel"
                    name="phone_number"
                    className="form-input"
                    placeholder="Enter your phone number"
                    value={formData.phone_number}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              ) : (
                <>
                  <div className="form-group">
                    <label className="form-label">Username</label>
                    <input
                      type="text"
                      name="username"
                      className="form-input"
                      placeholder="Enter username"
                      value={formData.username}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Password</label>
                    <input
                      type="password"
                      name="password"
                      className="form-input"
                      placeholder="Enter password"
                      value={formData.password}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </>
              )}

              <button type="submit" className="btn-primary" disabled={loading} style={{ marginTop: '2rem' }}>
                {loading ? <Loader2 className="animate-spin" /> : 'Login'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default LoginTerminal;
