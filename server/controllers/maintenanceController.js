const pool = require('../config/db');

// GET /api/maintenance
const getMaintenanceLogs = async (req, res) => {
    try {
        const { vehicle_id } = req.query;
        let query = `
      SELECT m.*, v.name as vehicle_name, v.license_plate
      FROM maintenance_logs m
      LEFT JOIN vehicles v ON m.vehicle_id = v.id
      WHERE 1=1
    `;
        const params = [];
        if (vehicle_id) { query += ' AND m.vehicle_id = ?'; params.push(vehicle_id); }
        query += ' ORDER BY m.id DESC';
        const [rows] = await pool.query(query, params);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch maintenance logs.' });
    }
};

// POST /api/maintenance
const createMaintenanceLog = async (req, res) => {
    const { vehicle_id, description, cost, service_date } = req.body;
    if (!vehicle_id || !description || !service_date) {
        return res.status(400).json({ message: 'vehicle_id, description, and service_date are required.' });
    }

    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        // Check vehicle exists and is not already retired
        const [vehicles] = await conn.query('SELECT * FROM vehicles WHERE id = ?', [vehicle_id]);
        if (vehicles.length === 0) {
            await conn.rollback(); conn.release();
            return res.status(404).json({ message: 'Vehicle not found.' });
        }
        if (vehicles[0].status === 'Retired') {
            await conn.rollback(); conn.release();
            return res.status(400).json({ message: 'Cannot add service log for a retired vehicle.' });
        }

        // Insert maintenance log
        const [result] = await conn.query(
            'INSERT INTO maintenance_logs (vehicle_id, description, cost, service_date) VALUES (?, ?, ?, ?)',
            [vehicle_id, description, cost || 0, service_date]
        );

        // Auto-toggle vehicle status to "In Shop"
        await conn.query('UPDATE vehicles SET status = "In Shop" WHERE id = ?', [vehicle_id]);

        await conn.commit();
        conn.release();
        res.status(201).json({ message: 'Maintenance logged. Vehicle is now In Shop.', id: result.insertId });
    } catch (err) {
        await conn.rollback();
        conn.release();
        console.error(err);
        res.status(500).json({ message: 'Failed to create maintenance log.' });
    }
};

// PATCH /api/maintenance/:id/complete
const completeMaintenance = async (req, res) => {
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        const [logs] = await conn.query('SELECT * FROM maintenance_logs WHERE id = ?', [req.params.id]);
        if (logs.length === 0) { await conn.rollback(); conn.release(); return res.status(404).json({ message: 'Log not found.' }); }

        await conn.query('UPDATE maintenance_logs SET completed_at = NOW() WHERE id = ?', [req.params.id]);
        // Return vehicle to available pool
        await conn.query('UPDATE vehicles SET status = "Available" WHERE id = ?', [logs[0].vehicle_id]);

        await conn.commit();
        conn.release();
        res.json({ message: 'Maintenance complete. Vehicle is now Available.' });
    } catch (err) {
        await conn.rollback();
        conn.release();
        res.status(500).json({ message: 'Failed to complete maintenance.' });
    }
};

// DELETE /api/maintenance/:id
const deleteMaintenanceLog = async (req, res) => {
    try {
        await pool.query('DELETE FROM maintenance_logs WHERE id = ?', [req.params.id]);
        res.json({ message: 'Maintenance log deleted.' });
    } catch (err) {
        res.status(500).json({ message: 'Failed to delete maintenance log.' });
    }
};

module.exports = { getMaintenanceLogs, createMaintenanceLog, completeMaintenance, deleteMaintenanceLog };
