import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Bike, ArrowRight, LogOut, CheckCircle, Package, XCircle } from 'lucide-react';
import { Navigate } from 'react-router-dom';

const RiderTerminal = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [token, setToken] = useState(localStorage.getItem('rider_token') || '');
  const [view, setView] = useState('available'); // available, pending, completed
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({ revenue: 0, debt: 0 });

  useEffect(() => {
    if (token) {
      fetchStats();
      if (view === 'available') fetchPendingOrders();
      if (view === 'pending') fetchMyOrders('accepted');
      if (view === 'completed') fetchMyOrders('completed');
    }
  }, [token, view]);

  const api = axios.create({
    baseURL: 'http://localhost:3000/api/v1',
    headers: { Authorization: `Bearer ${token}` }
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await axios.post('http://localhost:3000/api/v1/auth/rider/login', { username, password });
      localStorage.setItem('rider_token', response.data.token);
      setToken(response.data.token);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to connect to server.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('rider_token');
    setToken('');
  };

  const fetchStats = async () => {
    try {
      const res = await api.get('/rider/stats');
      setStats(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchPendingOrders = async () => {
    try {
      const res = await api.get('/rider/orders/pending');
      setOrders(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchMyOrders = async (status) => {
    try {
      const res = await api.get(`/rider/orders/my?status=${status}`);
      setOrders(res.data);
    } catch (err) { console.error(err); }
  };

  const acceptOrder = async (id) => {
    try {
      await api.post(`/rider/orders/${id}/accept`);
      alert('Order accepted! It is now in your Pending Orders.');
      fetchPendingOrders();
    } catch (err) { alert('Failed to accept order.'); }
  };

  const completeOrder = async (id) => {
    try {
      await api.post(`/rider/orders/${id}/complete`);
      alert('Order marked as complete!');
      fetchStats();
      fetchMyOrders('accepted');
    } catch (err) { alert('Failed to complete order.'); }
  };

  const cancelOrder = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this order? It will be returned to the available pool.')) return;
    try {
      await api.post(`/rider/orders/${id}/cancel`);
      alert('Order cancelled and returned to available pool.');
      fetchMyOrders('accepted');
    } catch (err) { alert('Failed to cancel order.'); }
  };

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="dashboard-layout animate-fade-in">
      <div className="dashboard-nav">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div className="terminal-logo" style={{ width: '40px', height: '40px', marginBottom: 0 }}><Bike size={20} /></div>
          <h2>Rider Terminal</h2>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button onClick={() => setView('available')} className="btn-primary" style={{ padding: '0.5rem 1rem', width: 'auto' }}>Available Orders</button>
          <button onClick={() => setView('pending')} className="btn-primary" style={{ padding: '0.5rem 1rem', width: 'auto' }}>My Pending Orders</button>
          <button onClick={() => setView('completed')} className="btn-primary" style={{ padding: '0.5rem 1rem', width: 'auto' }}>Completed</button>
          <button onClick={handleLogout} className="btn-primary" style={{ padding: '0.5rem 1rem', width: 'auto', background: 'var(--error-color)' }}><LogOut size={16} /> Logout</button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '2rem', marginBottom: '2rem' }}>
        <div className="glass-container" style={{ flex: 1, textAlign: 'center', padding: '1.5rem' }}>
          <h3 style={{ color: 'var(--text-secondary)' }}>Total Revenue</h3>
          <h2 style={{ fontSize: '2.5rem', color: 'var(--success-color)' }}>{stats.revenue} PKR</h2>
          <p style={{ fontSize: '0.875rem' }}>(Earned from deliveries)</p>
        </div>
        <div className="glass-container" style={{ flex: 1, textAlign: 'center', padding: '1.5rem' }}>
          <h3 style={{ color: 'var(--text-secondary)' }}>App Debt</h3>
          <h2 style={{ fontSize: '2.5rem', color: 'var(--error-color)' }}>{stats.debt} PKR</h2>
          <p style={{ fontSize: '0.875rem' }}>(Commission owed to app)</p>
        </div>
      </div>

      <div>
        <h3 style={{ marginBottom: '1rem' }}>
          {view === 'available' ? 'Available Orders' : view === 'pending' ? 'My Pending Orders' : 'Completed Orders'}
        </h3>
        
        {orders.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)' }}>No orders found.</p>
        ) : (
          <div style={{ display: 'grid', gap: '1rem' }}>
            {orders.map(order => (
              <div key={order.id} className="glass-container" style={{ padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Package size={18} /> Order #{order.id}</h4>
                  <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}><strong>Restaurant:</strong> {order.restaurant_name}</p>
                  <p style={{ color: 'var(--text-secondary)' }}><strong>Address:</strong> {order.address}</p>
                  <p style={{ color: 'var(--text-secondary)' }}><strong>Customer Phone:</strong> {order.customer_phone}</p>
                  <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.5rem', fontSize: '0.9rem' }}>
                    <span><strong>Total Bill:</strong> {order.total_amount} PKR</span>
                    <span style={{ color: 'var(--success-color)' }}><strong>Delivery Charge:</strong> {order.delivery_charges} PKR</span>
                    <span style={{ color: 'var(--error-color)' }}><strong>Commission:</strong> {order.app_commission} PKR</span>
                  </div>
                </div>
                <div>
                  {view === 'available' && (
                    <button onClick={() => acceptOrder(order.id)} className="btn-primary" style={{ width: 'auto', padding: '0.5rem 1.5rem' }}>Accept</button>
                  )}
                  {view === 'pending' && (
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button onClick={() => cancelOrder(order.id)} className="btn-primary" style={{ width: 'auto', padding: '0.5rem 1rem', background: 'var(--error-color)' }}><XCircle size={18} /> Cancel</button>
                      <button onClick={() => completeOrder(order.id)} className="btn-primary" style={{ width: 'auto', padding: '0.5rem 1rem', background: 'var(--success-color)' }}><CheckCircle size={18} /> Complete</button>
                    </div>
                  )}
                  {view === 'completed' && (
                    <span style={{ color: 'var(--success-color)', fontWeight: 'bold' }}>✓ Completed</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default RiderTerminal;
