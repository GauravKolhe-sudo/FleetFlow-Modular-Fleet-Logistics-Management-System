const pool = require('../config/db');

// GET /api/trips
const getTrips = async (req, res) => {
    try {
        const { status } = req.query;
        let query = `
      SELECT t.*, v.name as vehicle_name, v.license_plate, d.name as driver_name
      FROM trips t
      LEFT JOIN vehicles v ON t.vehicle_id = v.id
      LEFT JOIN drivers d ON t.driver_id = d.id
      WHERE 1=1
    `;
        const params = [];
        if (status) { query += ' AND t.status = ?'; params.push(status); }
        query += ' ORDER BY t.id DESC';
        const [rows] = await pool.query(query, params);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to fetch trips.' });
    }
};

// GET /api/trips/:id
const getTripById = async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT t.*, v.name as vehicle_name, v.license_plate, v.max_load_capacity,
              d.name as driver_name, d.license_expiry, d.status as driver_status
       FROM trips t
       LEFT JOIN vehicles v ON t.vehicle_id = v.id
       LEFT JOIN drivers d ON t.driver_id = d.id
       WHERE t.id = ?`,
            [req.params.id]
        );
        if (rows.length === 0) return res.status(404).json({ message: 'Trip not found.' });
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch trip.' });
    }
};

// POST /api/trips
const createTrip = async (req, res) => {
    const { vehicle_id, driver_id, cargo_weight, origin, destination } = req.body;
    if (!vehicle_id || !driver_id || !cargo_weight || !origin || !destination) {
        return res.status(400).json({ message: 'All fields are required.' });
    }

    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        // Fetch vehicle details
        const [vehicles] = await conn.query('SELECT * FROM vehicles WHERE id = ?', [vehicle_id]);
        if (vehicles.length === 0) { await conn.rollback(); return res.status(404).json({ message: 'Vehicle not found.' }); }
        const vehicle = vehicles[0];

        if (vehicle.status !== 'Available') {
            await conn.rollback();
            return res.status(400).json({ message: `Vehicle is not available. Current status: ${vehicle.status}` });
        }

        // Rule: Cargo weight must not exceed max load capacity
        if (parseFloat(cargo_weight) > parseFloat(vehicle.max_load_capacity)) {
            await conn.rollback();
            return res.status(400).json({
                message: `Cargo weight (${cargo_weight}kg) exceeds vehicle's max capacity (${vehicle.max_load_capacity}kg).`
            });
        }

        // Validate driver
        const [drivers] = await conn.query('SELECT * FROM drivers WHERE id = ?', [driver_id]);
        if (drivers.length === 0) { await conn.rollback(); return res.status(404).json({ message: 'Driver not found.' }); }
        const driver = drivers[0];

        if (driver.status !== 'Off Duty') {
            await conn.rollback();
            return res.status(400).json({ message: `Driver is not available. Current status: ${driver.status}` });
        }

        // Check license expiry
        const today = new Date();
        const licenseExpiry = new Date(driver.license_expiry);
        if (licenseExpiry < today) {
            await conn.rollback();
            return res.status(400).json({ message: `Driver's license expired on ${driver.license_expiry}. Cannot be assigned.` });
        }

        // Create trip
        const [result] = await conn.query(
            'INSERT INTO trips (vehicle_id, driver_id, cargo_weight, origin, destination, status, start_time) VALUES (?, ?, ?, ?, ?, "Dispatched", NOW())',
            [vehicle_id, driver_id, cargo_weight, origin, destination]
        );

        // Update vehicle and driver status
        await conn.query('UPDATE vehicles SET status = "On Trip" WHERE id = ?', [vehicle_id]);
        await conn.query('UPDATE drivers SET status = "On Duty" WHERE id = ?', [driver_id]);

        await conn.commit();
        conn.release();
        res.status(201).json({ message: 'Trip dispatched successfully.', tripId: result.insertId });
    } catch (err) {
        await conn.rollback();
        conn.release();
        console.error(err);
        res.status(500).json({ message: 'Failed to create trip.' });
    }
};

// PATCH /api/trips/:id/complete
const completeTrip = async (req, res) => {
    const { final_odometer } = req.body;
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        const [trips] = await conn.query('SELECT * FROM trips WHERE id = ?', [req.params.id]);
        if (trips.length === 0) { await conn.rollback(); conn.release(); return res.status(404).json({ message: 'Trip not found.' }); }
        const trip = trips[0];

        if (trip.status !== 'Dispatched') {
            await conn.rollback(); conn.release();
            return res.status(400).json({ message: 'Only dispatched trips can be completed.' });
        }

        await conn.query(
            'UPDATE trips SET status = "Completed", end_time = NOW(), final_odometer = ? WHERE id = ?',
            [final_odometer, req.params.id]
        );

        // Update odometer on vehicle and set status back to available
        if (final_odometer) {
            await conn.query('UPDATE vehicles SET odometer = ?, status = "Available" WHERE id = ?', [final_odometer, trip.vehicle_id]);
        } else {
            await conn.query('UPDATE vehicles SET status = "Available" WHERE id = ?', [trip.vehicle_id]);
        }

        // Update driver status
        await conn.query('UPDATE drivers SET status = "Off Duty" WHERE id = ?', [trip.driver_id]);

        await conn.commit();
        conn.release();
        res.json({ message: 'Trip completed.' });
    } catch (err) {
        await conn.rollback();
        conn.release();
        res.status(500).json({ message: 'Failed to complete trip.' });
    }
};

// PATCH /api/trips/:id/cancel
const cancelTrip = async (req, res) => {
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        const [trips] = await conn.query('SELECT * FROM trips WHERE id = ?', [req.params.id]);
        if (trips.length === 0) { await conn.rollback(); conn.release(); return res.status(404).json({ message: 'Trip not found.' }); }
        const trip = trips[0];

        await conn.query('UPDATE trips SET status = "Cancelled", end_time = NOW() WHERE id = ?', [req.params.id]);

        if (trip.status === 'Dispatched') {
            await conn.query('UPDATE vehicles SET status = "Available" WHERE id = ?', [trip.vehicle_id]);
            await conn.query('UPDATE drivers SET status = "Off Duty" WHERE id = ?', [trip.driver_id]);
        }

        await conn.commit();
        conn.release();
        res.json({ message: 'Trip cancelled.' });
    } catch (err) {
        await conn.rollback();
        conn.release();
        res.status(500).json({ message: 'Failed to cancel trip.' });
    }
};

module.exports = { getTrips, getTripById, createTrip, completeTrip, cancelTrip };
