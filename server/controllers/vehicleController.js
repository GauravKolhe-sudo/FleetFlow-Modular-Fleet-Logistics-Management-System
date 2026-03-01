const pool = require('../config/db');

// GET /api/vehicles
const getVehicles = async (req, res) => {
    try {
        const { type, status, region } = req.query;
        let query = 'SELECT * FROM vehicles WHERE 1=1';
        const params = [];
        if (type) { query += ' AND type = ?'; params.push(type); }
        if (status) { query += ' AND status = ?'; params.push(status); }
        if (region) { query += ' AND region = ?'; params.push(region); }
        query += ' ORDER BY id DESC';
        const [rows] = await pool.query(query, params);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to fetch vehicles.' });
    }
};

// GET /api/vehicles/:id
const getVehicleById = async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM vehicles WHERE id = ?', [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ message: 'Vehicle not found.' });
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch vehicle.' });
    }
};

// POST /api/vehicles
const createVehicle = async (req, res) => {
    const { name, license_plate, type, max_load_capacity, odometer, region } = req.body;
    if (!name || !license_plate || !type || !max_load_capacity) {
        return res.status(400).json({ message: 'Required fields missing.' });
    }
    try {
        const [result] = await pool.query(
            'INSERT INTO vehicles (name, license_plate, type, max_load_capacity, odometer, status, region) VALUES (?, ?, ?, ?, ?, "Available", ?)',
            [name, license_plate, type, max_load_capacity, odometer || 0, region || '']
        );
        res.status(201).json({ message: 'Vehicle created.', id: result.insertId });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'License plate already exists.' });
        res.status(500).json({ message: 'Failed to create vehicle.' });
    }
};

// PUT /api/vehicles/:id
const updateVehicle = async (req, res) => {
    const { name, license_plate, type, max_load_capacity, odometer, status, region } = req.body;
    try {
        await pool.query(
            'UPDATE vehicles SET name=?, license_plate=?, type=?, max_load_capacity=?, odometer=?, status=?, region=? WHERE id=?',
            [name, license_plate, type, max_load_capacity, odometer, status, region, req.params.id]
        );
        res.json({ message: 'Vehicle updated.' });
    } catch (err) {
        res.status(500).json({ message: 'Failed to update vehicle.' });
    }
};

// DELETE /api/vehicles/:id
const deleteVehicle = async (req, res) => {
    try {
        await pool.query('DELETE FROM vehicles WHERE id = ?', [req.params.id]);
        res.json({ message: 'Vehicle deleted.' });
    } catch (err) {
        res.status(500).json({ message: 'Failed to delete vehicle.' });
    }
};

// PATCH /api/vehicles/:id/retire
const retireVehicle = async (req, res) => {
    try {
        await pool.query('UPDATE vehicles SET status = "Retired" WHERE id = ?', [req.params.id]);
        res.json({ message: 'Vehicle retired.' });
    } catch (err) {
        res.status(500).json({ message: 'Failed to retire vehicle.' });
    }
};

module.exports = { getVehicles, getVehicleById, createVehicle, updateVehicle, deleteVehicle, retireVehicle };
