-- FleetFlow Database Schema
-- Run this in MySQL Workbench to create the database and all tables

CREATE DATABASE IF NOT EXISTS fleetflow_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE fleetflow_db;

-- Users table for authentication and RBAC
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('manager', 'dispatcher', 'safety_officer', 'analyst') NOT NULL DEFAULT 'dispatcher',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Vehicles table for asset management
CREATE TABLE IF NOT EXISTS vehicles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    license_plate VARCHAR(20) NOT NULL UNIQUE,
    type ENUM('Truck', 'Van', 'Bike') NOT NULL,
    max_load_capacity DECIMAL(10,2) NOT NULL COMMENT 'Max load in kg',
    odometer DECIMAL(10,2) DEFAULT 0 COMMENT 'Odometer reading in km',
    status ENUM('Available', 'On Trip', 'In Shop', 'Retired') NOT NULL DEFAULT 'Available',
    region VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Drivers table for human resource management
CREATE TABLE IF NOT EXISTS drivers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    license_number VARCHAR(50) NOT NULL UNIQUE,
    license_expiry DATE NOT NULL,
    category VARCHAR(20) NOT NULL COMMENT 'Van, Truck, Bike',
    phone VARCHAR(20),
    status ENUM('On Duty', 'Off Duty', 'Suspended') NOT NULL DEFAULT 'Off Duty',
    safety_score DECIMAL(5,2) DEFAULT 100.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Trips table for dispatch workflow
CREATE TABLE IF NOT EXISTS trips (
    id INT AUTO_INCREMENT PRIMARY KEY,
    vehicle_id INT NOT NULL,
    driver_id INT NOT NULL,
    cargo_weight DECIMAL(10,2) NOT NULL COMMENT 'Cargo weight in kg',
    origin VARCHAR(255) NOT NULL,
    destination VARCHAR(255) NOT NULL,
    status ENUM('Draft', 'Dispatched', 'Completed', 'Cancelled') NOT NULL DEFAULT 'Dispatched',
    start_time TIMESTAMP NULL,
    end_time TIMESTAMP NULL,
    final_odometer DECIMAL(10,2) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE RESTRICT,
    FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE RESTRICT
);

-- Maintenance logs for vehicle health tracking
CREATE TABLE IF NOT EXISTS maintenance_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    vehicle_id INT NOT NULL,
    description TEXT NOT NULL,
    cost DECIMAL(10,2) DEFAULT 0,
    service_date DATE NOT NULL,
    completed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
);

-- Expenses for financial tracking (fuel, maintenance, insurance)
CREATE TABLE IF NOT EXISTS expenses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    vehicle_id INT NOT NULL,
    trip_id INT NULL,
    type ENUM('Fuel', 'Maintenance', 'Insurance', 'Other') NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    liters DECIMAL(10,2) NULL COMMENT 'Only for Fuel expenses',
    date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
    FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE SET NULL
);

-- Sample seed data for testing

-- Default admin user (password: Admin@123)
INSERT INTO users (username, email, password, role) VALUES
('Fleet Admin', 'admin@fleetflow.com', '$2a$10$rQnM3VRmjsXWH8X4gMOuyu11AjvHIBb9XbFe0oPxVjt6E5OTNhRYe', 'manager'),
('John Dispatcher', 'dispatcher@fleetflow.com', '$2a$10$rQnM3VRmjsXWH8X4gMOuyu11AjvHIBb9XbFe0oPxVjt6E5OTNhRYe', 'dispatcher');

-- Sample vehicles
INSERT INTO vehicles (name, license_plate, type, max_load_capacity, odometer, status, region) VALUES
('Tata Ace Van-01', 'MH12AB1234', 'Van', 750.00, 12500.00, 'Available', 'Mumbai'),
('Mahindra Truck-01', 'DL01CD5678', 'Truck', 5000.00, 89000.00, 'Available', 'Delhi'),
('Honda Activa Bike-01', 'KA03EF9012', 'Bike', 50.00, 4500.00, 'Available', 'Bangalore'),
('Force Van-02', 'GJ05GH3456', 'Van', 1200.00, 33000.00, 'In Shop', 'Ahmedabad'),
('Ashok Leyland Truck-02', 'TN07IJ7890', 'Truck', 8000.00, 120000.00, 'Available', 'Chennai');

-- Sample drivers
INSERT INTO drivers (name, license_number, license_expiry, category, phone, status, safety_score) VALUES
('Rajesh Kumar', 'MH-2023-001234', '2027-06-30', 'Van', '9876543210', 'Off Duty', 95.00),
('Suresh Singh', 'DL-2022-005678', '2026-12-31', 'Truck', '9876543211', 'Off Duty', 88.50),
('Anil Sharma', 'KA-2024-009012', '2028-03-15', 'Bike', '9876543212', 'Off Duty', 97.00),
('Vijay Patel', 'GJ-2021-003456', '2025-01-10', 'Van', '9876543213', 'Suspended', 60.00),
('Deepak Murthy', 'TN-2023-007890', '2026-09-20', 'Truck', '9876543214', 'Off Duty', 91.00);
