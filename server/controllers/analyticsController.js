const pool = require('../config/db');

// GET /api/expenses
const getExpenses = async (req, res) => {
    try {
        const { vehicle_id, type } = req.query;
        let query = `
      SELECT e.*, v.name as vehicle_name, v.license_plate
      FROM expenses e
      LEFT JOIN vehicles v ON e.vehicle_id = v.id
      WHERE 1=1
    `;
        const params = [];
        if (vehicle_id) { query += ' AND e.vehicle_id = ?'; params.push(vehicle_id); }
        if (type) { query += ' AND e.type = ?'; params.push(type); }
        query += ' ORDER BY e.date DESC';
        const [rows] = await pool.query(query, params);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch expenses.' });
    }
};

// POST /api/expenses
const createExpense = async (req, res) => {
    const { vehicle_id, trip_id, type, amount, liters, date } = req.body;
    if (!vehicle_id || !type || !amount || !date) {
        return res.status(400).json({ message: 'vehicle_id, type, amount, and date are required.' });
    }
    try {
        const [result] = await pool.query(
            'INSERT INTO expenses (vehicle_id, trip_id, type, amount, liters, date) VALUES (?, ?, ?, ?, ?, ?)',
            [vehicle_id, trip_id || null, type, amount, liters || null, date]
        );
        res.status(201).json({ message: 'Expense recorded.', id: result.insertId });
    } catch (err) {
        res.status(500).json({ message: 'Failed to record expense.' });
    }
};

// DELETE /api/expenses/:id
const deleteExpense = async (req, res) => {
    try {
        await pool.query('DELETE FROM expenses WHERE id = ?', [req.params.id]);
        res.json({ message: 'Expense deleted.' });
    } catch (err) {
        res.status(500).json({ message: 'Failed to delete expense.' });
    }
};

// GET /api/analytics/summary - Fleet overview for dashboard
const getDashboardSummary = async (req, res) => {
    try {
        const [[{ active_fleet }]] = await pool.query(`SELECT COUNT(*) as active_fleet FROM vehicles WHERE status = 'On Trip'`);
        const [[{ in_shop }]] = await pool.query(`SELECT COUNT(*) as in_shop FROM vehicles WHERE status = 'In Shop'`);
        const [[{ total_vehicles }]] = await pool.query(`SELECT COUNT(*) as total_vehicles FROM vehicles WHERE status != 'Retired'`);
        const [[{ idle_vehicles }]] = await pool.query(`SELECT COUNT(*) as idle_vehicles FROM vehicles WHERE status = 'Available'`);
        const [[{ pending_trips }]] = await pool.query(`SELECT COUNT(*) as pending_trips FROM trips WHERE status = 'Draft'`);
        const [[{ total_drivers }]] = await pool.query(`SELECT COUNT(*) as total_drivers FROM drivers`);
        const [[{ on_duty_drivers }]] = await pool.query(`SELECT COUNT(*) as on_duty_drivers FROM drivers WHERE status = 'On Duty'`);

        const utilization_rate = total_vehicles > 0 ? Math.round(((total_vehicles - idle_vehicles) / total_vehicles) * 100) : 0;

        res.json({
            active_fleet,
            in_shop,
            total_vehicles,
            idle_vehicles,
            pending_trips,
            total_drivers,
            on_duty_drivers,
            utilization_rate,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to fetch summary.' });
    }
};

// GET /api/analytics/vehicle-costs
const getVehicleCosts = async (req, res) => {
    try {
        const [rows] = await pool.query(`
      SELECT
        v.id, v.name, v.license_plate, v.type,
        COALESCE(SUM(e.amount), 0) as total_cost,
        COALESCE(SUM(CASE WHEN e.type = 'Fuel' THEN e.amount ELSE 0 END), 0) as fuel_cost,
        COALESCE(SUM(CASE WHEN e.type = 'Maintenance' THEN e.amount ELSE 0 END), 0) as maintenance_cost,
        COALESCE(SUM(e.liters), 0) as total_liters,
        COUNT(DISTINCT t.id) as total_trips,
        COALESCE(MAX(t.final_odometer), v.odometer) - v.odometer as km_traveled
      FROM vehicles v
      LEFT JOIN expenses e ON v.id = e.vehicle_id
      LEFT JOIN trips t ON v.id = t.vehicle_id AND t.status = 'Completed'
      WHERE v.status != 'Retired'
      GROUP BY v.id
      ORDER BY total_cost DESC
    `);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to fetch vehicle costs.' });
    }
};

// GET /api/analytics/driver-performance
const getDriverPerformance = async (req, res) => {
    try {
        const [rows] = await pool.query(`
      SELECT
        d.id, d.name, d.status, d.safety_score, d.license_expiry,
        COUNT(DISTINCT t.id) as total_trips,
        SUM(CASE WHEN t.status = 'Completed' THEN 1 ELSE 0 END) as completed_trips,
        SUM(CASE WHEN t.status = 'Cancelled' THEN 1 ELSE 0 END) as cancelled_trips,
        ROUND(
          CASE WHEN COUNT(DISTINCT t.id) > 0
            THEN (CAST(SUM(CASE WHEN t.status = 'Completed' THEN 1 ELSE 0 END) AS FLOAT) / COUNT(DISTINCT t.id)) * 100
            ELSE 0
          END, 1
        ) as completion_rate
      FROM drivers d
      LEFT JOIN trips t ON d.id = t.driver_id
      GROUP BY d.id
      ORDER BY completion_rate DESC
    `);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to fetch driver performance.' });
    }
};

module.exports = { getExpenses, createExpense, deleteExpense, getDashboardSummary, getVehicleCosts, getDriverPerformance };
