-- 1. Users table (Patients & Admins)
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(50),
  date_of_birth DATE,
  address TEXT,
  role VARCHAR(50) DEFAULT 'patient',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Doctors table (Approved/Active doctors)
CREATE TABLE IF NOT EXISTS doctors (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(50),
  specialization VARCHAR(255),
  department VARCHAR(255),
  qualification VARCHAR(255),
  experience INT,
  consultation_fee DECIMAL(10, 2) DEFAULT 0.00,
  about TEXT,
  languages VARCHAR(255), -- comma-separated
  address TEXT,
  status VARCHAR(50) DEFAULT 'Active',
  approved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  approved_by VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Pending Doctors table (Applications awaiting review)
CREATE TABLE IF NOT EXISTS pending_doctors (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(50),
  specialization VARCHAR(255),
  experience INT,
  hospital VARCHAR(255),
  degree_file_name VARCHAR(255),
  degree_file_type VARCHAR(255),
  degree_file_size INT,
  degree_url TEXT, -- Base64 certificate string
  status VARCHAR(50) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Rejected Doctors audit table
CREATE TABLE IF NOT EXISTS rejected_doctors (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(50),
  specialization VARCHAR(255),
  hospital VARCHAR(255),
  reason TEXT,
  rejected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  rejected_by VARCHAR(255)
);

-- 5. Appointments table
CREATE TABLE IF NOT EXISTS appointments (
  id VARCHAR(36) PRIMARY KEY,
  patient_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  doctor_id VARCHAR(36) NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  time_slot VARCHAR(20) NOT NULL,
  status VARCHAR(50) DEFAULT 'Scheduled', -- Scheduled, Rescheduled, Cancelled, Completed
  notes TEXT,
  prescription TEXT,
  doctor_notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Doctor Schedules table
CREATE TABLE IF NOT EXISTS schedules (
  doctor_id VARCHAR(36) PRIMARY KEY REFERENCES doctors(id) ON DELETE CASCADE,
  schedule_json TEXT NOT NULL, -- JSON string storing mon-fri availability
  consultation_duration INT DEFAULT 30,
  buffer_time INT DEFAULT 5
);

-- 7. Messages table
CREATE TABLE IF NOT EXISTS messages (
  id VARCHAR(36) PRIMARY KEY,
  patient_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  doctor_id VARCHAR(36) NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  sender VARCHAR(50) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
