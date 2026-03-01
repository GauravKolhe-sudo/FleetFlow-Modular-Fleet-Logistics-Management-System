const db = require('./config/db');
const bcrypt = require('bcryptjs');

async function initDB() {
  console.log('🛠️ Re-initializing SQLite Database...');

  const schema = `
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      role TEXT CHECK(role IN ('manager', 'dispatcher', 'safety_officer', 'analyst')) DEFAULT 'dispatcher',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS vehicles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      license_plate TEXT NOT NULL UNIQUE,
      type TEXT CHECK(type IN ('Truck', 'Van', 'Bike')) NOT NULL,
      max_load_capacity REAL NOT NULL,
      odometer REAL DEFAULT 0,
      status TEXT CHECK(status IN ('Available', 'On Trip', 'In Shop', 'Retired')) DEFAULT 'Available',
      region TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS drivers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      license_number TEXT NOT NULL UNIQUE,
      license_expiry DATE NOT NULL,
      category TEXT NOT NULL,
      phone TEXT,
      status TEXT CHECK(status IN ('On Duty', 'Off Duty', 'Suspended')) DEFAULT 'Off Duty',
      safety_score REAL DEFAULT 100.00,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS trips (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vehicle_id INTEGER NOT NULL,
      driver_id INTEGER NOT NULL,
      cargo_weight REAL NOT NULL,
      origin TEXT NOT NULL,
      destination TEXT NOT NULL,
      status TEXT CHECK(status IN ('Draft', 'Dispatched', 'Completed', 'Cancelled')) DEFAULT 'Dispatched',
      start_time TIMESTAMP NULL,
      end_time TIMESTAMP NULL,
      final_odometer REAL NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id),
      FOREIGN KEY (driver_id) REFERENCES drivers(id)
    );

    CREATE TABLE IF NOT EXISTS maintenance_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vehicle_id INTEGER NOT NULL,
      description TEXT NOT NULL,
      cost REAL DEFAULT 0,
      service_date DATE NOT NULL,
      completed_at TIMESTAMP NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id)
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vehicle_id INTEGER NOT NULL,
      trip_id INTEGER NULL,
      type TEXT CHECK(type IN ('Fuel', 'Maintenance', 'Insurance', 'Other')) NOT NULL,
      amount REAL NOT NULL,
      liters REAL NULL,
      date DATE NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id),
      FOREIGN KEY (trip_id) REFERENCES trips(id)
    );
  `;

  try {
    await db.exec(schema);
    console.log('✅ SQLite Schema verified.');

    const [existingUsers] = await db.execute('SELECT id FROM users LIMIT 1');
    if (existingUsers.length === 0) {
      console.log('🌱 Seeding sample data...');
      const hashedPassword = await bcrypt.hash('Admin@123', 10);

      // Default users
      await db.execute('INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)', ['Fleet Admin', 'admin@fleetflow.com', hashedPassword, 'manager']);
      await db.execute('INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)', ['John Dispatcher', 'dispatcher@fleetflow.com', hashedPassword, 'dispatcher']);

      // Sample vehicles
      const vehicles = [
        ['Tata Ace Van-01', 'MH12AB1234', 'Van', 750, 12500, 'Available', 'Mumbai'],
        ['Mahindra Truck-01', 'DL01CD5678', 'Truck', 5000, 89000, 'Available', 'Delhi'],
        ['Honda Activa Bike-01', 'KA03EF9012', 'Bike', 50, 4500, 'Available', 'Bangalore'],
        ['Force Van-02', 'GJ05GH3456', 'Van', 1200, 33000, 'In Shop', 'Ahmedabad']
      ];
      for (const v of vehicles) {
        await db.execute('INSERT INTO vehicles (name, license_plate, type, max_load_capacity, odometer, status, region) VALUES (?, ?, ?, ?, ?, ?, ?)', v);
      }

      // Sample drivers
      const drivers = [
        ['Rajesh Kumar', 'MH-2023-001234', '2027-06-30', 'Van', '9876543210', 'Off Duty', 95],
        ['Suresh Singh', 'DL-2022-005678', '2026-12-31', 'Truck', '9876543211', 'Off Duty', 88],
        ['Anil Sharma', 'KA-2024-009012', '2028-03-15', 'Bike', '9876543212', 'Off Duty', 97]
      ];
      for (const d of drivers) {
        await db.execute('INSERT INTO drivers (name, license_number, license_expiry, category, phone, status, safety_score) VALUES (?, ?, ?, ?, ?, ?, ?)', d);
      }

      console.log('✅ Seed data inserted.');
    }

    console.log('✨ SQLite Init successful.');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error during init:', err);
    process.exit(1);
  }
}

initDB();
