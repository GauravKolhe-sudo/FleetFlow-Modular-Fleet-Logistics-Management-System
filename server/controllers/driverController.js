const pool = require('../config/db');

// GET /api/drivers
const getDrivers = async (req, res) => {
    try {
        const { status } = req.query;
        let query = 'SELECT * FROM drivers WHERE 1=1';
        const params = [];
        if (status) { query += ' AND status = ?'; params.push(status); }
        query += ' ORDER BY id DESC';
        const [rows] = await pool.query(query, params);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch drivers.' });
    }
};

// GET /api/drivers/:id
const getDriverById = async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM drivers WHERE id = ?', [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ message: 'Driver not found.' });
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch driver.' });
    }
};

// POST /api/drivers
const createDriver = async (req, res) => {
    const { name, license_number, license_expiry, category, phone, safety_score } = req.body;
    if (!name || !license_number || !license_expiry || !category) {
        return res.status(400).json({ message: 'Required fields missing.' });
    }
    try {
        const [result] = await pool.query(
            'INSERT INTO drivers (name, license_number, license_expiry, category, phone, status, safety_score) VALUES (?, ?, ?, ?, ?, "Off Duty", ?)',
            [name, license_number, license_expiry, category, phone || '', safety_score || 100]
        );
        res.status(201).json({ message: 'Driver created.', id: result.insertId });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'License number already exists.' });
        res.status(500).json({ message: 'Failed to create driver.' });
    }
};

// PUT /api/drivers/:id
const updateDriver = async (req, res) => {
    const { name, license_number, license_expiry, category, phone, status, safety_score } = req.body;
    try {
        await pool.query(
            'UPDATE drivers SET name=?, license_number=?, license_expiry=?, category=?, phone=?, status=?, safety_score=? WHERE id=?',
            [name, license_number, license_expiry, category, phone, status, safety_score, req.params.id]
        );
        res.json({ message: 'Driver updated.' });
    } catch (err) {
        res.status(500).json({ message: 'Failed to update driver.' });
    }
};

// DELETE /api/drivers/:id
const deleteDriver = async (req, res) => {
    try {
        await pool.query('DELETE FROM drivers WHERE id = ?', [req.params.id]);
        res.json({ message: 'Driver deleted.' });
    } catch (err) {
        res.status(500).json({ message: 'Failed to delete driver.' });
    }
};

// PATCH /api/drivers/:id/status
const updateDriverStatus = async (req, res) => {
    const { status } = req.body;
    if (!['On Duty', 'Off Duty', 'Suspended'].includes(status)) {
        return res.status(400).json({ message: 'Invalid status value.' });
    }
    try {
        await pool.query('UPDATE drivers SET status = ? WHERE id = ?', [status, req.params.id]);
        res.json({ message: `Driver status updated to ${status}.` });
    } catch (err) {
        res.status(500).json({ message: 'Failed to update driver status.' });
    }
};

module.exports = { getDrivers, getDriverById, createDriver, updateDriver, deleteDriver, updateDriverStatus };
