const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.use(authenticateToken, requireRole(['rider']));

// Get available (pending) orders
router.get('/orders/pending', async (req, res) => {
    try {
        const result = await db.query(`
            SELECT o.*, r.name as restaurant_name, u.phone_number as customer_phone
            FROM Orders o
            JOIN Restaurants r ON o.restaurant_id = r.id
            JOIN Users u ON o.customer_id = u.user_id
            WHERE o.status = 'pending'
            ORDER BY o.created_at DESC
        `);
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Get rider's own orders (accepted or completed)
router.get('/orders/my', async (req, res) => {
    const { status } = req.query;
    try {
        let query = `
            SELECT o.*, r.name as restaurant_name, u.phone_number as customer_phone
            FROM Orders o
            JOIN Restaurants r ON o.restaurant_id = r.id
            JOIN Users u ON o.customer_id = u.user_id
            WHERE o.rider_id = $1
        `;
        const params = [req.user.user_id];
        if (status) {
            params.push(status);
            query += ` AND o.status = $2`;
        }
        query += ` ORDER BY o.created_at DESC`;

        const result = await db.query(query, params);
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Accept an order
router.post('/orders/:id/accept', async (req, res) => {
    try {
        const result = await db.query(
            `UPDATE Orders SET status = 'accepted', rider_id = $1 
             WHERE id = $2 AND status = 'pending' RETURNING *`,
            [req.user.user_id, req.params.id]
        );
        if (result.rows.length === 0) {
            return res.status(400).json({ error: 'Order not available or already accepted' });
        }
        res.json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Cancel an accepted order (un-assign)
router.post('/orders/:id/cancel', async (req, res) => {
    try {
        const result = await db.query(
            `UPDATE Orders SET status = 'pending', rider_id = NULL 
             WHERE id = $1 AND rider_id = $2 AND status = 'accepted' RETURNING *`,
            [req.params.id, req.user.user_id]
        );
        if (result.rows.length === 0) {
            return res.status(400).json({ error: 'Cannot cancel this order' });
        }
        res.json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Complete an order
router.post('/orders/:id/complete', async (req, res) => {
    try {
        const result = await db.query(
            `UPDATE Orders SET status = 'completed' 
             WHERE id = $1 AND rider_id = $2 AND status = 'accepted' RETURNING *`,
            [req.params.id, req.user.user_id]
        );
        if (result.rows.length === 0) {
            return res.status(400).json({ error: 'Order not valid for completion' });
        }
        res.json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Get Rider Stats
router.get('/stats', async (req, res) => {
    try {
        const result = await db.query(
            `SELECT 
                SUM(delivery_charges) as total_revenue, 
                SUM(app_commission) as total_debt 
             FROM Orders 
             WHERE rider_id = $1 AND status = 'completed'`,
            [req.user.user_id]
        );
        res.json({
            revenue: result.rows[0].total_revenue || 0,
            debt: result.rows[0].total_debt || 0
        });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
