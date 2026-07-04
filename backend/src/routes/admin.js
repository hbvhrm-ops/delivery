const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, requireRole } = require('../middleware/auth');
const bcrypt = require('bcrypt');

router.use(authenticateToken, requireRole(['super_admin', 'restaurant_admin']));

// Categories
router.get('/categories', async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM Categories ORDER BY name');
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/categories', async (req, res) => {
    const { name } = req.body;
    try {
        const result = await db.query('INSERT INTO Categories (name) VALUES ($1) RETURNING *', [name]);
        res.json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/categories/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM Categories WHERE id = $1', [req.params.id]);
        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Restaurants
router.get('/restaurants', async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM Restaurants ORDER BY id');
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/restaurants', async (req, res) => {
    const { name, location, delivery_charges } = req.body;
    try {
        const result = await db.query(
            'INSERT INTO Restaurants (name, location, delivery_charges) VALUES ($1, $2, $3) RETURNING *',
            [name, location, delivery_charges || 0]
        );
        res.json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/restaurants/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM Restaurants WHERE id = $1', [req.params.id]);
        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Menu Items
router.get('/menu-items', async (req, res) => {
    try {
        const result = await db.query(`
            SELECT m.*, r.name as restaurant_name, c.name as category_name 
            FROM MenuItems m
            LEFT JOIN Restaurants r ON m.restaurant_id = r.id
            LEFT JOIN Categories c ON m.category_id = c.id
        `);
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/menu-items', async (req, res) => {
    const { restaurant_id, category_id, name, price, description } = req.body;
    try {
        const result = await db.query(
            'INSERT INTO MenuItems (restaurant_id, category_id, name, price, description) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [restaurant_id, category_id, name, price, description]
        );
        res.json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/menu-items/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM MenuItems WHERE id = $1', [req.params.id]);
        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Riders
router.post('/riders', async (req, res) => {
    const { username, password } = req.body;
    try {
        const hash = await bcrypt.hash(password, 10);
        const result = await db.query(
            'INSERT INTO Users (role, username, password_hash) VALUES ($1, $2, $3) RETURNING user_id, username, role',
            ['rider', username, hash]
        );
        res.json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Revenue
router.get('/revenue', async (req, res) => {
    try {
        const result = await db.query("SELECT SUM(app_commission) as total_revenue FROM Orders WHERE status = 'completed'");
        res.json({ total_revenue: result.rows[0].total_revenue || 0 });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
