import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Smartphone, ArrowRight, UtensilsCrossed, LogOut, ShoppingCart, ArrowLeft, CheckCircle, XCircle, Edit2 } from 'lucide-react';
import { Navigate } from 'react-router-dom';

const CustomerTerminal = () => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const [token, setToken] = useState(localStorage.getItem('customer_token') || '');
  const [view, setView] = useState('restaurants'); // 'restaurants' or 'categories'
  const [restaurants, setRestaurants] = useState([]);
  const [categories, setCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [cart, setCart] = useState([]);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [myOrders, setMyOrders] = useState([]);
  const [editingOrderId, setEditingOrderId] = useState(null);

  useEffect(() => {
    if (token) {
      fetchRestaurants();
      fetchCategories();
      fetchMyOrders();
    }
  }, [token]);

  const api = axios.create({
    baseURL: 'http://localhost:3000/api/v1',
    headers: { Authorization: `Bearer ${token}` }
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await axios.post('http://localhost:3000/api/v1/auth/customer/login', { phone_number: phoneNumber });
      localStorage.setItem('customer_token', response.data.token);
      setToken(response.data.token);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to connect to server.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('customer_token');
    setToken('');
    setCart([]);
  };

  const fetchRestaurants = async () => {
    try {
      const res = await api.get('/customer/restaurants');
      setRestaurants(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchMyOrders = async () => {
    try {
      const res = await api.get('/customer/orders/my');
      setMyOrders(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchCategories = async () => {
    try {
      const res = await api.get('/customer/categories');
      setCategories(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchMenuByRestaurant = async (restaurant) => {
    setSelectedRestaurant(restaurant);
    setSelectedCategory(null);
    try {
      const res = await api.get(`/customer/menu-items?restaurant_id=${restaurant.id}`);
      setMenuItems(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchMenuByCategory = async (category) => {
    setSelectedCategory(category);
    setSelectedRestaurant(null);
    try {
      const res = await api.get(`/customer/menu-items?category_id=${category.id}`);
      setMenuItems(res.data);
    } catch (err) { console.error(err); }
  };

  const addToCart = (item) => {
    // Basic cart logic: only one restaurant per order
    if (cart.length > 0 && cart[0].restaurant_id !== item.restaurant_id) {
      alert('You can only order from one restaurant at a time. Please clear cart or continue with current restaurant.');
      return;
    }
    const existing = cart.find(c => c.menu_item_id === item.id);
    if (existing) {
      setCart(cart.map(c => c.menu_item_id === item.id ? { ...c, quantity: c.quantity + 1 } : c));
    } else {
      setCart([...cart, { menu_item_id: item.id, name: item.name, price: item.price, quantity: 1, restaurant_id: item.restaurant_id, delivery_charges: item.delivery_charges }]);
    }
  };

  const decreaseQuantity = (menu_item_id) => {
    setCart(cart.map(c => {
      if (c.menu_item_id === menu_item_id) {
        return { ...c, quantity: c.quantity - 1 };
      }
      return c;
    }).filter(c => c.quantity > 0));
  };

  const cancelOrder = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    try {
      await api.post(`/customer/orders/${id}/cancel`);
      alert('Order cancelled successfully.');
      fetchMyOrders();
    } catch (err) { alert(err.response?.data?.error || 'Failed to cancel order.'); }
  };

  const startEditOrder = (order) => {
    setEditingOrderId(order.id);
    setCart(order.items || []);
    setDeliveryAddress(order.address);
    setView('categories');
    alert('You are now editing your order. Modify your cart and click Update Order.');
  };

  const submitOrder = async () => {
    if (cart.length === 0) return;
    if (!deliveryAddress.trim()) {
      alert('Please enter your delivery address.');
      return;
    }
    try {
      const payload = {
        restaurant_id: cart[0].restaurant_id,
        items: cart,
        total_amount: cart.reduce((acc, item) => acc + (item.price * item.quantity), 0),
        address: deliveryAddress,
        delivery_charges: cart[0].delivery_charges
      };

      if (editingOrderId) {
        await api.put(`/customer/orders/${editingOrderId}`, payload);
      } else {
        await api.post('/customer/orders', payload);
      }

      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 4000);
      setCart([]);
      setDeliveryAddress('');
      setEditingOrderId(null);
      fetchMyOrders();
    } catch (err) {
      alert(`Failed to ${editingOrderId ? 'update' : 'place'} order: ` + (err.response?.data?.error || err.message));
    }
  };

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="dashboard-layout animate-fade-in">
      <div className="dashboard-nav">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div className="terminal-logo" style={{ width: '40px', height: '40px', marginBottom: 0 }}><UtensilsCrossed size={20} /></div>
          <h2>Swat Delivery</h2>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button onClick={() => { setView('restaurants'); setMenuItems([]); }} className="btn-primary" style={{ padding: '0.5rem 1rem', width: 'auto' }}>Restaurants</button>
          <button onClick={() => { setView('categories'); setMenuItems([]); }} className="btn-primary" style={{ padding: '0.5rem 1rem', width: 'auto' }}>Order Now</button>
          <button onClick={() => { setView('my-orders'); fetchMyOrders(); setMenuItems([]); }} className="btn-primary" style={{ padding: '0.5rem 1rem', width: 'auto', background: 'rgba(255,255,255,0.1)' }}>My Orders</button>
          <button onClick={handleLogout} className="btn-primary" style={{ padding: '0.5rem 1rem', width: 'auto', background: 'var(--error-color)' }}><LogOut size={16} /> Logout</button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '2rem' }}>
        <div style={{ flex: 1 }}>
          {view === 'my-orders' && (
            <div>
              <h3 style={{ marginBottom: '1rem' }}>My Recent Orders</h3>
              {myOrders.length === 0 ? <p style={{ color: 'var(--text-secondary)' }}>No orders found.</p> : (
                <div style={{ display: 'grid', gap: '1rem' }}>
                  {myOrders.map(order => {
                    const isEditable = order.status !== 'cancelled' && order.status !== 'completed';
                    return (
                      <div key={order.id} className="glass-container" style={{ padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                            Order #{order.id} - <span style={{ color: order.status === 'completed' ? 'var(--success-color)' : order.status === 'cancelled' ? 'var(--error-color)' : 'var(--primary-color)' }}>{order.status.toUpperCase()}</span>
                          </h4>
                          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}><strong>Restaurant:</strong> {order.restaurant_name}</p>
                          <p style={{ color: 'var(--text-secondary)' }}><strong>Total:</strong> {order.total_amount} PKR (incl. {order.delivery_charges} PKR delivery)</p>
                          <div style={{ marginTop: '0.5rem' }}>
                            {order.items && order.items.map((item, idx) => (
                              <span key={idx} style={{ display: 'inline-block', background: 'rgba(255,255,255,0.1)', padding: '2px 8px', borderRadius: '12px', fontSize: '0.8rem', marginRight: '4px', marginBottom: '4px' }}>{item.quantity}x {item.name}</span>
                            ))}
                          </div>
                        </div>
                        <div>
                          {isEditable && (
                            <div style={{ display: 'flex', gap: '0.5rem', flexDirection: 'column' }}>
                              <button onClick={() => startEditOrder(order)} className="btn-primary" style={{ width: '100%', padding: '0.5rem 1rem', background: 'rgba(255,255,255,0.1)' }}><Edit2 size={16} /> Edit Order</button>
                              <button onClick={() => cancelOrder(order.id)} className="btn-primary" style={{ width: '100%', padding: '0.5rem 1rem', background: 'var(--error-color)' }}><XCircle size={16} /> Cancel</button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {view === 'restaurants' && !selectedRestaurant && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1rem' }}>
              {restaurants.map(r => (
                <div key={r.id} className="glass-container" style={{ padding: '1.5rem', cursor: 'pointer' }} onClick={() => fetchMenuByRestaurant(r)}>
                  <h3>{r.name}</h3>
                  <p style={{ color: 'var(--text-secondary)' }}>Delivery: {r.delivery_charges} PKR</p>
                </div>
              ))}
            </div>
          )}

          {view === 'categories' && !selectedCategory && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
              {categories.map(c => (
                <div key={c.id} className="glass-container" style={{ padding: '1.5rem', cursor: 'pointer', textAlign: 'center' }} onClick={() => fetchMenuByCategory(c)}>
                  <h3>{c.name}</h3>
                </div>
              ))}
            </div>
          )}

          {menuItems.length > 0 && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                <button 
                  onClick={() => { setMenuItems([]); setSelectedRestaurant(null); setSelectedCategory(null); }} 
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem' }}
                >
                  <ArrowLeft size={16} /> Back
                </button>
                <h3 style={{ margin: 0 }}>
                  {selectedRestaurant ? `Menu for ${selectedRestaurant.name}` : `Items in ${selectedCategory?.name}`}
                </h3>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
                {menuItems.map(item => (
                  <div key={item.id} className="glass-container" style={{ padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h4>{item.name}</h4>
                      <p style={{ color: 'var(--text-secondary)' }}>{item.description}</p>
                      <p style={{ color: 'var(--primary-color)', fontWeight: 'bold' }}>{item.price} PKR</p>
                      {view === 'categories' && <p style={{ fontSize: '0.8rem', color: '#ccc' }}>From: {item.restaurant_name} (Delivery: {item.delivery_charges} PKR)</p>}
                    </div>
                    <button onClick={() => addToCart(item)} className="btn-primary" style={{ width: 'auto', padding: '0.5rem 1rem' }}>Add</button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Cart Sidebar */}
        <div className="glass-container" style={{ width: '300px', height: 'fit-content' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}><ShoppingCart size={20} /> Cart</h3>
          {cart.length === 0 ? <p style={{ color: 'var(--text-secondary)' }}>Your cart is empty.</p> : (
            <div>
              {cart.map(item => (
                <div key={item.menu_item_id} style={{ display: 'flex', flexDirection: 'column', marginBottom: '0.75rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--surface-border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ fontWeight: 500 }}>{item.name}</span>
                    <span>{item.price * item.quantity} PKR</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <button 
                      onClick={() => decreaseQuantity(item.menu_item_id)} 
                      style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff', width: '28px', height: '28px', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      -
                    </button>
                    <span style={{ minWidth: '16px', textAlign: 'center' }}>{item.quantity}</span>
                    <button 
                      onClick={() => addToCart({ id: item.menu_item_id, restaurant_id: item.restaurant_id })} 
                      style={{ background: 'var(--primary-color)', border: 'none', color: '#000', width: '28px', height: '28px', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
              <hr style={{ margin: '1rem 0', borderColor: 'var(--surface-border)' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span>Delivery:</span>
                <span>{cart[0].delivery_charges} PKR</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', marginBottom: '1rem' }}>
                <span>Total:</span>
                <span>{cart.reduce((acc, item) => acc + (item.price * item.quantity), 0) + Number(cart[0].delivery_charges)} PKR</span>
              </div>
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="Enter Delivery Address" 
                  value={deliveryAddress} 
                  onChange={e => setDeliveryAddress(e.target.value)} 
                  required 
                />
              </div>
              <button onClick={submitOrder} className="btn-primary">{editingOrderId ? 'Update Order' : 'Place Order'}</button>
              {editingOrderId && (
                <button onClick={() => { setEditingOrderId(null); setCart([]); setDeliveryAddress(''); }} style={{ background: 'transparent', border: '1px solid var(--surface-border)', color: 'var(--text-secondary)', width: '100%', padding: '0.75rem', borderRadius: '12px', marginTop: '0.5rem', cursor: 'pointer' }}>Cancel Editing</button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Beautiful Success Notification Toast */}
      {showSuccess && (
        <div className="animate-fade-in" style={{
          position: 'fixed',
          top: '2rem',
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'rgba(225, 48, 108, 0.15)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          border: '1px solid rgba(225, 48, 108, 0.4)',
          color: 'var(--text-primary)',
          padding: '1rem 2rem',
          borderRadius: '50px',
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          boxShadow: '0 8px 32px rgba(225, 48, 108, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
          zIndex: 1000,
        }}>
          <CheckCircle size={28} style={{ color: 'var(--primary-color)' }} />
          <div>
            <h4 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600 }}>Order Confirmed!</h4>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Your food is being prepared and will be delivered soon.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerTerminal;
