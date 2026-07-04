import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ShieldCheck, ArrowRight, LogOut, Plus, Trash2 } from 'lucide-react';
import { Navigate } from 'react-router-dom';

const AdminTerminal = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [token, setToken] = useState(localStorage.getItem('admin_token') || '');
  const [view, setView] = useState('restaurants'); // restaurants, categories, menu-items, riders
  
  const [restaurants, setRestaurants] = useState([]);
  const [categories, setCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [revenue, setRevenue] = useState(0);

  // Form states
  const [newCat, setNewCat] = useState('');
  const [newRest, setNewRest] = useState({ name: '', location: '', delivery_charges: '' });
  const [newMenu, setNewMenu] = useState({ restaurant_id: '', category_id: '', name: '', price: '', description: '' });
  const [newRider, setNewRider] = useState({ username: '', password: '' });

  const api = axios.create({
    baseURL: 'http://localhost:3000/api/v1',
    headers: { Authorization: `Bearer ${token}` }
  });

  useEffect(() => {
    if (token) {
      if (view === 'restaurants') fetchRestaurants();
      if (view === 'categories') fetchCategories();
      if (view === 'food-items') { fetchRestaurants(); fetchCategories(); fetchMenuItems(); }
      fetchRevenue();
    }
  }, [token, view]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await axios.post('http://localhost:3000/api/v1/auth/admin/login', { username, password });
      localStorage.setItem('admin_token', response.data.token);
      setToken(response.data.token);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to connect to server.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    setToken('');
  };

  // Fetching
  const fetchRestaurants = async () => {
    try { const res = await api.get('/admin/restaurants'); setRestaurants(res.data); } catch (e) {}
  };
  const fetchCategories = async () => {
    try { const res = await api.get('/admin/categories'); setCategories(res.data); } catch (e) {}
  };
  const fetchMenuItems = async () => {
    try { const res = await api.get('/admin/menu-items'); setMenuItems(res.data); } catch (e) {}
  };
  const fetchRevenue = async () => {
    try { const res = await api.get('/admin/revenue'); setRevenue(res.data.total_revenue); } catch (e) {}
  };

  // Adding
  const addCategory = async (e) => {
    e.preventDefault();
    try { await api.post('/admin/categories', { name: newCat }); setNewCat(''); fetchCategories(); } catch (err) { alert(err.message); }
  };
  const addRestaurant = async (e) => {
    e.preventDefault();
    try { await api.post('/admin/restaurants', newRest); setNewRest({ name: '', location: '', delivery_charges: '' }); fetchRestaurants(); } catch (err) { alert(err.message); }
  };
  const addMenuItem = async (e) => {
    e.preventDefault();
    try { await api.post('/admin/menu-items', newMenu); setNewMenu({ restaurant_id: '', category_id: '', name: '', price: '', description: '' }); fetchMenuItems(); } catch (err) { alert(err.message); }
  };
  const addRider = async (e) => {
    e.preventDefault();
    try { 
      await api.post('/admin/riders', newRider); 
      alert(`Rider ${newRider.username} created successfully!`);
      setNewRider({ username: '', password: '' }); 
    } catch (err) { alert(err.message); }
  };

  // Deleting
  const deleteItem = async (endpoint, id, fetcher) => {
    try { await api.delete(`/admin/${endpoint}/${id}`); fetcher(); } catch (err) { alert(err.message); }
  };

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="dashboard-layout animate-fade-in">
      <div className="dashboard-nav">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div className="terminal-logo" style={{ width: '40px', height: '40px', marginBottom: 0 }}><ShieldCheck size={20} /></div>
          <h2>Admin Terminal</h2>
          <div style={{ marginLeft: '1rem', padding: '0.5rem 1rem', background: 'rgba(42, 157, 143, 0.2)', color: 'var(--success-color)', borderRadius: '8px', fontWeight: 'bold' }}>
            App Revenue: {revenue} PKR
          </div>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          {['restaurants', 'categories', 'food-items', 'riders'].map(v => (
             <button key={v} onClick={() => setView(v)} className="btn-primary" style={{ padding: '0.5rem 1rem', width: 'auto', background: view === v ? 'var(--primary-color)' : 'rgba(255,255,255,0.1)', color: view === v ? '#000' : '#fff' }}>
               {v.charAt(0).toUpperCase() + v.slice(1).replace('-', ' ')}
             </button>
          ))}
          <button onClick={handleLogout} className="btn-primary" style={{ padding: '0.5rem 1rem', width: 'auto', background: 'var(--error-color)' }}><LogOut size={16} /> Logout</button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '2rem' }}>
        {/* Forms Section */}
        <div className="glass-container" style={{ flex: '0 0 350px', height: 'fit-content' }}>
          {view === 'categories' && (
            <form onSubmit={addCategory}>
              <h3>Add Category</h3>
              <div className="form-group" style={{ marginTop: '1rem' }}>
                <input type="text" className="form-input" placeholder="Category Name (e.g. Burger)" value={newCat} onChange={e => setNewCat(e.target.value)} required />
              </div>
              <button type="submit" className="btn-primary"><Plus size={16}/> Add</button>
            </form>
          )}

          {view === 'restaurants' && (
            <form onSubmit={addRestaurant}>
              <h3>Add Restaurant</h3>
              <div className="form-group" style={{ marginTop: '1rem' }}>
                <input type="text" className="form-input" placeholder="Restaurant Name" value={newRest.name} onChange={e => setNewRest({...newRest, name: e.target.value})} required />
              </div>
              <div className="form-group">
                <input type="text" className="form-input" placeholder="Location" value={newRest.location} onChange={e => setNewRest({...newRest, location: e.target.value})} />
              </div>
              <div className="form-group">
                <input type="number" className="form-input" placeholder="Delivery Charges" value={newRest.delivery_charges} onChange={e => setNewRest({...newRest, delivery_charges: e.target.value})} required />
              </div>
              <button type="submit" className="btn-primary"><Plus size={16}/> Add</button>
            </form>
          )}

          {view === 'food-items' && (
            <form onSubmit={addMenuItem}>
              <h3>Add Food Item</h3>
              <div className="form-group" style={{ marginTop: '1rem' }}>
                <select className="form-input" value={newMenu.restaurant_id} onChange={e => setNewMenu({...newMenu, restaurant_id: e.target.value})} required>
                  <option value="">Select Restaurant</option>
                  {restaurants.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <select className="form-input" value={newMenu.category_id} onChange={e => setNewMenu({...newMenu, category_id: e.target.value})} required>
                  <option value="">Select Category</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <input type="text" className="form-input" placeholder="Item Name" value={newMenu.name} onChange={e => setNewMenu({...newMenu, name: e.target.value})} required />
              </div>
              <div className="form-group">
                <input type="number" className="form-input" placeholder="Price" value={newMenu.price} onChange={e => setNewMenu({...newMenu, price: e.target.value})} required />
              </div>
              <div className="form-group">
                <input type="text" className="form-input" placeholder="Description" value={newMenu.description} onChange={e => setNewMenu({...newMenu, description: e.target.value})} />
              </div>
              <button type="submit" className="btn-primary"><Plus size={16}/> Add</button>
            </form>
          )}

          {view === 'riders' && (
            <form onSubmit={addRider}>
              <h3>Create Rider Account</h3>
              <div className="form-group" style={{ marginTop: '1rem' }}>
                <input type="text" className="form-input" placeholder="Username" value={newRider.username} onChange={e => setNewRider({...newRider, username: e.target.value})} required />
              </div>
              <div className="form-group">
                <input type="password" className="form-input" placeholder="Password" value={newRider.password} onChange={e => setNewRider({...newRider, password: e.target.value})} required />
              </div>
              <button type="submit" className="btn-primary"><Plus size={16}/> Create Rider</button>
            </form>
          )}
        </div>

        {/* List Section */}
        <div style={{ flex: 1 }}>
          {view === 'categories' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
              {categories.map(c => (
                <div key={c.id} className="glass-container" style={{ padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>{c.name}</span>
                  <button onClick={() => deleteItem('categories', c.id, fetchCategories)} style={{ background: 'none', border: 'none', color: 'var(--error-color)', cursor: 'pointer' }}><Trash2 size={18}/></button>
                </div>
              ))}
            </div>
          )}

          {view === 'restaurants' && (
            <div style={{ display: 'grid', gap: '1rem' }}>
              {restaurants.map(r => (
                <div key={r.id} className="glass-container" style={{ padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h4>{r.name}</h4>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Loc: {r.location} | Delivery: {r.delivery_charges} PKR</p>
                  </div>
                  <button onClick={() => deleteItem('restaurants', r.id, fetchRestaurants)} style={{ background: 'none', border: 'none', color: 'var(--error-color)', cursor: 'pointer' }}><Trash2 size={18}/></button>
                </div>
              ))}
            </div>
          )}

          {view === 'food-items' && (
            <div style={{ display: 'grid', gap: '1rem' }}>
              {menuItems.map(m => (
                <div key={m.id} className="glass-container" style={{ padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h4>{m.name} <span style={{ color: 'var(--primary-color)' }}>({m.price} PKR)</span></h4>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{m.restaurant_name} | {m.category_name}</p>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{m.description}</p>
                  </div>
                  <button onClick={() => deleteItem('menu-items', m.id, fetchMenuItems)} style={{ background: 'none', border: 'none', color: 'var(--error-color)', cursor: 'pointer' }}><Trash2 size={18}/></button>
                </div>
              ))}
            </div>
          )}
          
          {view === 'riders' && (
             <div className="glass-container">
               <p style={{ color: 'var(--text-secondary)' }}>Use the form on the left to create new rider credentials. They can immediately log in using the Rider Terminal.</p>
             </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminTerminal;
