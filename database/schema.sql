-- Meridian ERM MySQL Database Schema
-- Run via `npm run db:init` inside /server or import directly into MySQL 8+

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  employee_id VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('Admin', 'Manager', 'Employee') NOT NULL DEFAULT 'Employee',
  department VARCHAR(100) NOT NULL DEFAULT 'Operations',
  position VARCHAR(120) NULL,
  phone VARCHAR(40) NULL,
  location VARCHAR(120) NOT NULL DEFAULT 'Chicago, IL',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_login DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_users_email (email),
  INDEX idx_users_department (department)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS departments (
  id VARCHAR(20) NOT NULL,
  code VARCHAR(10) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  head VARCHAR(120) NOT NULL,
  headcount INT UNSIGNED NOT NULL DEFAULT 0,
  annual_budget DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  utilized_budget DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  location VARCHAR(120) NOT NULL DEFAULT 'HQ',
  status ENUM('Active', 'Restructuring') NOT NULL DEFAULT 'Active',
  description VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS employees (
  id VARCHAR(20) NOT NULL,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  phone VARCHAR(40) NULL,
  department_id VARCHAR(20) NULL,
  position VARCHAR(120) NOT NULL,
  location VARCHAR(120) NOT NULL,
  hire_date DATE NOT NULL,
  salary DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  employment_type ENUM('Full-Time', 'Part-Time', 'Contract') NOT NULL DEFAULT 'Full-Time',
  status ENUM('Active', 'On Leave', 'Inactive') NOT NULL DEFAULT 'Active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_employees_department FOREIGN KEY (department_id)
    REFERENCES departments(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS projects (
  id VARCHAR(20) NOT NULL,
  name VARCHAR(160) NOT NULL,
  client VARCHAR(140) NULL,
  department_id VARCHAR(20) NULL,
  lead VARCHAR(120) NOT NULL,
  start_date DATE NULL,
  end_date DATE NULL,
  budget DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  spent DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  progress TINYINT UNSIGNED NOT NULL DEFAULT 0,
  priority ENUM('High', 'Medium', 'Low') NOT NULL DEFAULT 'Medium',
  status ENUM('Active', 'On Hold', 'Completed') NOT NULL DEFAULT 'Active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_projects_department FOREIGN KEY (department_id)
    REFERENCES departments(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tasks (
  id VARCHAR(20) NOT NULL,
  title VARCHAR(200) NOT NULL,
  project_id VARCHAR(20) NULL,
  department_id VARCHAR(20) NULL,
  assignee VARCHAR(120) NOT NULL,
  due_date DATE NULL,
  priority ENUM('High', 'Medium', 'Low') NOT NULL DEFAULT 'Medium',
  status ENUM('Pending', 'In Progress', 'Pending Review', 'Overdue', 'Completed') NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_tasks_project FOREIGN KEY (project_id)
    REFERENCES projects(id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_tasks_department FOREIGN KEY (department_id)
    REFERENCES departments(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS expenses (
  id VARCHAR(20) NOT NULL,
  expense_date DATE NOT NULL,
  category VARCHAR(100) NOT NULL,
  description VARCHAR(255) NOT NULL,
  department_id VARCHAR(20) NULL,
  submitted_by VARCHAR(120) NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  status ENUM('Pending', 'Approved', 'Rejected') NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_expenses_department FOREIGN KEY (department_id)
    REFERENCES departments(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS attendance (
  id VARCHAR(20) NOT NULL,
  attendance_date DATE NOT NULL,
  employee_id VARCHAR(20) NOT NULL,
  employee_name VARCHAR(120) NOT NULL,
  department VARCHAR(100) NOT NULL,
  check_in VARCHAR(20) NULL,
  check_out VARCHAR(20) NULL,
  hours DECIMAL(4, 1) NOT NULL DEFAULT 0.0,
  status ENUM('Present', 'Late', 'On Leave', 'Absent') NOT NULL DEFAULT 'Present',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_attendance_date (attendance_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
