const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, requireRole } = require('../middleware/auth');

// Public or basic authenticated routes for fetching data
router.get('/restaurants', authenticateToken, async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM Restaurants ORDER BY id');
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/categories', authenticateToken, async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM Categories ORDER BY name');
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/menu-items', authenticateToken, async (req, res) => {
    const { restaurant_id, category_id } = req.query;
    try {
        let query = `
            SELECT m.*, r.name as restaurant_name, r.delivery_charges 
            FROM MenuItems m
            JOIN Restaurants r ON m.restaurant_id = r.id
            WHERE 1=1
        `;
        const params = [];
        if (restaurant_id) {
            params.push(restaurant_id);
            query += ` AND m.restaurant_id = $${params.length}`;
        }
        if (category_id) {
            params.push(category_id);
            query += ` AND m.category_id = $${params.length}`;
        }
        const result = await db.query(query, params);
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Create Order (Requires customer role)
router.post('/orders', authenticateToken, requireRole(['customer']), async (req, res) => {
    const { restaurant_id, items, address, delivery_charges } = req.body;
    
    // items should be [{ menu_item_id, quantity, price }]
    if (!items || items.length === 0) return res.status(400).json({ error: 'No items in order' });

    const total_amount = items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
    const app_commission = 20.00; // Fixed app commission as requested

    try {
        await db.query('BEGIN');

        const orderResult = await db.query(
            `INSERT INTO Orders (customer_id, restaurant_id, total_amount, delivery_charges, app_commission, address) 
             VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
            [req.user.user_id, restaurant_id, total_amount, delivery_charges, app_commission, address]
        );

        const order = orderResult.rows[0];

        for (const item of items) {
            await db.query(
                `INSERT INTO OrderItems (order_id, menu_item_id, quantity, price) VALUES ($1, $2, $3, $4)`,
                [order.id, item.menu_item_id, item.quantity, item.price]
            );
        }

        await db.query('COMMIT');
        res.json(order);
    } catch (err) {
        await db.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    }
});
// Get Customer's Orders
router.get('/orders/my', authenticateToken, requireRole(['customer']), async (req, res) => {
    try {
        const query = `
            SELECT o.*, r.name as restaurant_name,
            (
                SELECT json_agg(
                    json_build_object(
                        'menu_item_id', oi.menu_item_id,
                        'name', m.name,
                        'quantity', oi.quantity,
                        'price', oi.price,
                        'restaurant_id', o.restaurant_id,
                        'delivery_charges', o.delivery_charges
                    )
                )
                FROM OrderItems oi
                JOIN MenuItems m ON oi.menu_item_id = m.id
                WHERE oi.order_id = o.id
            ) as items
            FROM Orders o
            JOIN Restaurants r ON o.restaurant_id = r.id
            WHERE o.customer_id = $1
            ORDER BY o.created_at DESC
        `;
        const result = await db.query(query, [req.user.user_id]);
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Cancel Order
router.post('/orders/:id/cancel', authenticateToken, requireRole(['customer']), async (req, res) => {
    try {
        const orderId = req.params.id;
        const checkQuery = `SELECT * FROM Orders WHERE id = $1 AND customer_id = $2`;
        const checkResult = await db.query(checkQuery, [orderId, req.user.user_id]);
        
        if (checkResult.rows.length === 0) return res.status(404).json({ error: 'Order not found' });
        
        const order = checkResult.rows[0];
        if (order.status === 'completed' || order.status === 'cancelled') {
            return res.status(400).json({ error: 'Order cannot be cancelled' });
        }

        const updateQuery = `UPDATE Orders SET status = 'cancelled' WHERE id = $1 RETURNING *`;
        const result = await db.query(updateQuery, [orderId]);
        res.json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Edit Order
router.put('/orders/:id', authenticateToken, requireRole(['customer']), async (req, res) => {
    const orderId = req.params.id;
    const { items, total_amount, delivery_charges } = req.body;
    
    try {
        await db.query('BEGIN');
        
        const checkQuery = `SELECT * FROM Orders WHERE id = $1 AND customer_id = $2`;
        const checkResult = await db.query(checkQuery, [orderId, req.user.user_id]);
        
        if (checkResult.rows.length === 0) throw new Error('Order not found');
        const order = checkResult.rows[0];
        
        if (order.status === 'completed' || order.status === 'cancelled') {
            throw new Error('Order cannot be modified');
        }

        // Delete old items
        await db.query(`DELETE FROM OrderItems WHERE order_id = $1`, [orderId]);
        
        // Insert new items
        for (const item of items) {
            await db.query(
                `INSERT INTO OrderItems (order_id, menu_item_id, quantity, price) VALUES ($1, $2, $3, $4)`,
                [orderId, item.menu_item_id, item.quantity, item.price]
            );
        }

        // Update total
        const updateResult = await db.query(
            `UPDATE Orders SET total_amount = $1, delivery_charges = $2 WHERE id = $3 RETURNING *`,
            [total_amount, delivery_charges, orderId]
        );

        await db.query('COMMIT');
        res.json(updateResult.rows[0]);
    } catch (err) {
        await db.query('ROLLBACK');
        res.status(400).json({ error: err.message });
    }
});

module.exports = router;
