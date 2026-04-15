const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
require('dotenv').config();

const schemaSql = `
-- 1. Users & Profiles
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS profiles (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL UNIQUE,
    full_name VARCHAR(255) NOT NULL,
    avatar_url TEXT,
    banner_url TEXT,
    department VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_roles (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL UNIQUE,
    role ENUM('admin', 'team_leader', 'senior', 'junior', 'intern') DEFAULT 'intern',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 2. Attendance & Leaves
CREATE TABLE IF NOT EXISTS attendance (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    date DATE NOT NULL,
    check_in_time TIMESTAMP NULL,
    break_start_time TIMESTAMP NULL,
    break_end_time TIMESTAMP NULL,
    check_out_time TIMESTAMP NULL,
    total_break_duration INT DEFAULT 0,
    total_hours DECIMAL(5,2) DEFAULT 0.00,
    status ENUM('present', 'absent', 'on_leave', 'checked_in', 'on_break', 'not_checked_in') DEFAULT 'not_checked_in',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY user_date_unique (user_id, date),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS leaves (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    leave_type VARCHAR(100) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    reason TEXT,
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 3. Projects & Tasks
CREATE TABLE IF NOT EXISTS projects (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    team_id VARCHAR(36),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    problem_statement TEXT,
    start_date DATE,
    end_date DATE,
    technologies JSON,
    time_spent VARCHAR(100),
    file_url TEXT,
    status ENUM('active', 'completed', 'on_hold') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS project_members (
    id VARCHAR(36) PRIMARY KEY,
    project_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NOT NULL,
    role VARCHAR(50) DEFAULT 'member',
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY project_user_unique (project_id, user_id)
);

CREATE TABLE IF NOT EXISTS tasks (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    assigned_by VARCHAR(36),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status ENUM('pending', 'in_progress', 'completed', 'delayed', 'switched', 'quit', 'time_up') DEFAULT 'pending',
    priority ENUM('low', 'medium', 'high') DEFAULT 'medium',
    deadline DATETIME,
    emergency BOOLEAN DEFAULT FALSE,
    start_date DATETIME NULL,
    end_date DATETIME NULL,
    timer_days INT DEFAULT 0,
    timer_hours INT DEFAULT 0,
    timer_minutes INT DEFAULT 0,
    timer_seconds INT DEFAULT 0,
    attachment_url TEXT NULL,
    attachment_type VARCHAR(50) DEFAULT 'file',
    switch_reason TEXT NULL,
    quit_reason TEXT NULL,
    time_up_reason TEXT NULL,
    allocated_time_minutes INT,
    time_spent_minutes INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL
);

-- 4. Learning & Communications
CREATE TABLE IF NOT EXISTS courses (
    id VARCHAR(36) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100),
    video_url TEXT,
    pdf_url TEXT,
    target_roles JSON,
    created_by VARCHAR(36),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS news (
    id VARCHAR(36) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    category VARCHAR(100),
    image_url TEXT,
    author_id VARCHAR(36),
    published_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE SET NULL
);

-- 5. Misc & Logs
CREATE TABLE IF NOT EXISTS reminders (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    remind_at TIMESTAMP NOT NULL,
    done BOOLEAN DEFAULT FALSE,
    snoozed_until TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS activity_logs (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    action TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tickets (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36),
    subject VARCHAR(255) NOT NULL,
    description TEXT,
    status ENUM('open', 'in-progress', 'resolved') DEFAULT 'open',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS calendar_events (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    start_time DATETIME NOT NULL,
    end_time DATETIME NOT NULL,
    type ENUM('meeting', 'task', 'leave', 'reminder') DEFAULT 'meeting',
    color VARCHAR(20),
    is_all_day BOOLEAN DEFAULT FALSE,
    location VARCHAR(255),
    participants JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS course_progress (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    course_id VARCHAR(36) NOT NULL,
    status ENUM('not_started', 'in_progress', 'completed') DEFAULT 'not_started',
    progress_percent INT DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    UNIQUE KEY user_course_unique (user_id, course_id)
);

-- 6. Teams & Real-time Chat
CREATE TABLE IF NOT EXISTS teams (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_by VARCHAR(36),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS team_members (
    team_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NOT NULL,
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (team_id, user_id),
    FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS messages (
    id VARCHAR(36) PRIMARY KEY,
    sender_id VARCHAR(36) NOT NULL,
    recipient_id VARCHAR(36), -- Null for team chat
    team_id VARCHAR(36),      -- Null for 1v1 chat
    content TEXT NULL,
    type ENUM('text', 'image', 'file', 'video', 'system') DEFAULT 'text',
    attachment_url TEXT NULL,
    attachment_name VARCHAR(255) NULL,
    is_saved BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (recipient_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE
);

-- 7. Advanced Project Roadmap
CREATE TABLE IF NOT EXISTS project_phases (
    id VARCHAR(36) PRIMARY KEY,
    project_id VARCHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    assignee_id VARCHAR(36),
    start_period VARCHAR(50), -- e.g. "Jan W1"
    end_period VARCHAR(50),   -- e.g. "Mar W4"
    status ENUM('done', 'active', 'pending') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (assignee_id) REFERENCES users(id) ON DELETE SET NULL
);
`;

async function setup() {
    let connection;
    try {
        console.log('--- RedBot Orbit Database Setup ---');
        console.log('Connecting to MySQL...');
        
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            multipleStatements: true
        });

        console.log('Creating database if not exists...');
        await connection.query('CREATE DATABASE IF NOT EXISTS ' + process.env.DB_NAME);
        await connection.query('USE ' + process.env.DB_NAME);

        console.log('Initializing tables...');
        await connection.query(schemaSql);
        console.log('Tables initialized successfully.');

        // Add default users if they don't exist
        const roles = ['admin', 'team_leader', 'senior', 'junior', 'intern'];
        for (const role of roles) {
            const email = `${role}@redbot.com`;
            const [existing] = await connection.query('SELECT * FROM users WHERE email = ?', [email]);
            
            if (existing.length === 0) {
                console.log(`Creating default ${role}...`);
                const userId = crypto.randomUUID();
                const hashedPw = await bcrypt.hash('password123', 10);
                
                await connection.execute('INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)', [userId, email, hashedPw]);
                await connection.execute('INSERT INTO profiles (id, user_id, full_name, department) VALUES (UUID(), ?, ?, ?)', [userId, `${role.replace('_', ' ').toUpperCase()} User`, 'Engineering']);
                await connection.execute('INSERT INTO user_roles (id, user_id, role) VALUES (UUID(), ?, ?)', [userId, role]);
                
                console.log(`Default ${role} created: ${email} / password123`);
            } else {
                // Ensure role exists if user does
                const [roleExists] = await connection.query('SELECT * FROM user_roles WHERE user_id = ?', [existing[0].id]);
                if (roleExists.length === 0) {
                    await connection.execute('INSERT INTO user_roles (id, user_id, role) VALUES (UUID(), ?, ?)', [existing[0].id, role]);
                }
            }
        }

        console.log('Setup complete!');
        process.exit(0);
    } catch (err) {
        console.error('Setup failed:', err);
        process.exit(1);
    } finally {
        if (connection) await connection.end();
    }
}

setup();
