-- Create Database
CREATE DATABASE IF NOT EXISTS disaster_management;
USE disaster_management;

-- Users Table (Role-Based Authentication)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('Admin', 'Rescue Team', 'Volunteer', 'Citizen') NOT NULL DEFAULT 'Citizen',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Alerts Table (Real-Time Disaster Alert System)
CREATE TABLE IF NOT EXISTS alerts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    description TEXT,
    severity ENUM('Low', 'Moderate', 'High', 'Critical') NOT NULL DEFAULT 'Moderate',
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    radius_km DECIMAL(5, 2) DEFAULT 10.00,
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Locations Table (Interactive Live Map)
CREATE TABLE IF NOT EXISTS locations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150),
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    type ENUM('Affected Area', 'Relief Camp', 'Safe Zone', 'Danger Zone') NOT NULL,
    severity ENUM('None', 'Low', 'Moderate', 'High', 'Critical') DEFAULT 'None',
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- SOS Requests Table (SOS Emergency Button)
CREATE TABLE IF NOT EXISTS sos_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    status ENUM('Pending', 'In Progress', 'Resolved') DEFAULT 'Pending',
    assigned_to INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL
);

-- Resources Table (Relief & Resource Management)
CREATE TABLE IF NOT EXISTS resources (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    type ENUM('Food', 'Medicine', 'Shelter', 'Water', 'Other') NOT NULL,
    quantity INT NOT NULL DEFAULT 0,
    unit VARCHAR(50) NOT NULL,
    location_id INT,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE SET NULL
);

-- Distribution Logs Table (For QR-based distribution tracking context)
CREATE TABLE IF NOT EXISTS distribution_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    resource_id INT NOT NULL,
    distributed_by INT,
    quantity INT NOT NULL,
    distributed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (resource_id) REFERENCES resources(id) ON DELETE CASCADE,
    FOREIGN KEY (distributed_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Volunteers Table (Relief & Resource Management)
CREATE TABLE IF NOT EXISTS volunteers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    skills TEXT,
    availability_status ENUM('Available', 'Busy', 'Offline') DEFAULT 'Available',
    assigned_location_id INT NULL,
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_location_id) REFERENCES locations(id) ON DELETE SET NULL
);

-- Disaster History Table (AI-Based Risk Prediction)
CREATE TABLE IF NOT EXISTS disaster_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    type VARCHAR(100) NOT NULL,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    date DATE NOT NULL,
    impact_score DECIMAL(5, 2), -- 0.00 to 100.00
    description TEXT
);

-- Prediction Results Table (AI-Based Risk Prediction)
CREATE TABLE IF NOT EXISTS prediction_results (
    id INT AUTO_INCREMENT PRIMARY KEY,
    region_name VARCHAR(100) NOT NULL,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    risk_type VARCHAR(100) NOT NULL, -- e.g., 'Flood', 'Earthquake'
    risk_score DECIMAL(5, 2) NOT NULL, -- Probability/Severity 0-100%
    prediction_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Reports Table (Citizen Reporting System)
CREATE TABLE IF NOT EXISTS reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    type ENUM('Damage', 'Missing Person', 'Hazard', 'Other') NOT NULL,
    description TEXT NOT NULL,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    media_url VARCHAR(255),
    is_verified BOOLEAN DEFAULT FALSE,
    verified_by INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Missing Persons Table (Citizen Reporting System)
CREATE TABLE IF NOT EXISTS missing_persons (
    id INT AUTO_INCREMENT PRIMARY KEY,
    report_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    age INT,
    gender ENUM('Male', 'Female', 'Other'),
    last_seen_location VARCHAR(255),
    status ENUM('Missing', 'Found', 'Deceased') DEFAULT 'Missing',
    recent_photo_url VARCHAR(255),
    FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE
);

-- Activity Logs Table (Role-Based Authentication / Auditing)
CREATE TABLE IF NOT EXISTS activity_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    action VARCHAR(255) NOT NULL,
    ip_address VARCHAR(45),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);
