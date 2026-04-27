const db = require('../db');

async function migrate() {
    try {
        console.log('--- Starting Attendance System Migration ---');

        // 1. Update Profiles with sequential Employee ID
        console.log('Updating profiles table...');
        const [cols] = await db.query("SHOW COLUMNS FROM profiles LIKE 'employee_id'");
        if (cols.length === 0) {
            await db.query(`ALTER TABLE profiles ADD COLUMN employee_id INT AUTO_INCREMENT UNIQUE FIRST;`);
        }

        // 2. Update Attendance table
        console.log('Updating attendance table...');
        const [attCols] = await db.query("SHOW COLUMNS FROM attendance");
        const existingAtt = attCols.map(c => c.Field);
        
        if (!existingAtt.includes('is_late')) await db.query('ALTER TABLE attendance ADD COLUMN is_late BOOLEAN DEFAULT FALSE');
        if (!existingAtt.includes('late_minutes')) await db.query('ALTER TABLE attendance ADD COLUMN late_minutes INT DEFAULT 0');
        if (!existingAtt.includes('shift_id')) await db.query('ALTER TABLE attendance ADD COLUMN shift_id VARCHAR(36)');
        if (!existingAtt.includes('correction_requested')) await db.query('ALTER TABLE attendance ADD COLUMN correction_requested BOOLEAN DEFAULT FALSE');
        if (!existingAtt.includes('correction_reason')) await db.query('ALTER TABLE attendance ADD COLUMN correction_reason TEXT');
        if (!existingAtt.includes('corrected_by')) await db.query('ALTER TABLE attendance ADD COLUMN corrected_by VARCHAR(36)');

        // 3. Update Leaves table
        console.log('Updating leaves table...');
        const [leafCols] = await db.query("SHOW COLUMNS FROM leaves");
        const existingLeaves = leafCols.map(c => c.Field);

        if (!existingLeaves.includes('number_of_days')) await db.query('ALTER TABLE leaves ADD COLUMN number_of_days INT DEFAULT 1');
        if (!existingLeaves.includes('approved_by')) await db.query('ALTER TABLE leaves ADD COLUMN approved_by VARCHAR(36)');
        if (!existingLeaves.includes('rejection_reason')) await db.query('ALTER TABLE leaves ADD COLUMN rejection_reason TEXT');

        // 4. Create Tables
        console.log('Creating additional tables...');
        
        await db.query(`CREATE TABLE IF NOT EXISTS shifts (
            id VARCHAR(36) PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            start_time TIME NOT NULL,
            end_time TIME NOT NULL,
            duration_hours INT NOT NULL,
            description TEXT,
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );`);

        await db.query(`CREATE TABLE IF NOT EXISTS employee_shifts (
            id VARCHAR(36) PRIMARY KEY,
            user_id VARCHAR(36) NOT NULL,
            shift_id VARCHAR(36) NOT NULL,
            assignment_date DATE NOT NULL,
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id),
            FOREIGN KEY (shift_id) REFERENCES shifts(id),
            UNIQUE KEY unique_assignment (user_id, assignment_date)
        );`);

        await db.query(`CREATE TABLE IF NOT EXISTS payroll (
            id VARCHAR(36) PRIMARY KEY,
            user_id VARCHAR(36) NOT NULL,
            month INT NOT NULL,
            year INT NOT NULL,
            basic_salary DECIMAL(10,2) NOT NULL,
            gross_salary DECIMAL(10,2),
            total_days_worked INT,
            total_hours_worked DECIMAL(8,2),
            overtime_hours DECIMAL(8,2),
            overtime_pay DECIMAL(10,2),
            deductions DECIMAL(10,2) DEFAULT 0,
            net_salary DECIMAL(10,2),
            status ENUM('draft', 'approved', 'paid', 'pending') DEFAULT 'draft',
            payment_date DATETIME,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id),
            UNIQUE KEY unique_payroll (user_id, month, year)
        );`);

        await db.query(`CREATE TABLE IF NOT EXISTS productivity (
            id VARCHAR(36) PRIMARY KEY,
            user_id VARCHAR(36) NOT NULL,
            productivity_date DATE NOT NULL,
            tasks_completed INT DEFAULT 0,
            tasks_assigned INT DEFAULT 0,
            hours_productive DECIMAL(5,2),
            projects VARCHAR(255),
            completion_percentage DECIMAL(5,2),
            notes TEXT,
            rating ENUM('poor', 'average', 'good', 'excellent') DEFAULT 'average',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id),
            INDEX idx_date_user (productivity_date, user_id)
        );`);

        await db.query(`CREATE TABLE IF NOT EXISTS attendance_corrections (
            id VARCHAR(36) PRIMARY KEY,
            attendance_id VARCHAR(36) NOT NULL,
            user_id VARCHAR(36) NOT NULL,
            requested_by VARCHAR(36) NOT NULL,
            corrected_check_in DATETIME,
            corrected_check_out DATETIME,
            reason_for_correction TEXT NOT NULL,
            status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
            approved_by VARCHAR(36),
            approval_date DATETIME,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (attendance_id) REFERENCES attendance(id),
            FOREIGN KEY (user_id) REFERENCES users(id),
            FOREIGN KEY (requested_by) REFERENCES users(id),
            FOREIGN KEY (approved_by) REFERENCES users(id)
        );`);

        console.log('\n✅ Migration completed succesfully !');
        process.exit(0);
    } catch (err) {
        console.error('\n❌ Migration Failed:', err);
        process.exit(1);
    }
}

migrate();
