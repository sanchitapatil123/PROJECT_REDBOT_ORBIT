-- REDBOT ORBIT COMPREHENSIVE TACTICAL SYNC
-- INITIALIZING MESSAGES AND PROJECT PHASES

CREATE TABLE IF NOT EXISTS messages (
    id VARCHAR(36) PRIMARY KEY,
    sender_id VARCHAR(36) NOT NULL,
    recipient_id VARCHAR(36) NULL,
    team_id VARCHAR(36) NULL,
    content TEXT,
    type ENUM('text', 'file', 'image', 'system') DEFAULT 'text',
    attachment_url TEXT NULL,
    attachment_name VARCHAR(255) NULL,
    is_saved BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (recipient_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS project_phases (
    id VARCHAR(36) PRIMARY KEY,
    project_id VARCHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    assignee_id VARCHAR(36) NULL,
    start_period VARCHAR(50),
    end_period VARCHAR(50),
    status ENUM('pending', 'active', 'done') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (assignee_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS project_phase_assignees (
    project_id VARCHAR(36) NOT NULL,
    phase_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NOT NULL,
    PRIMARY KEY (phase_id, user_id),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (phase_id) REFERENCES project_phases(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Ensure profiles has banner_url if it was missed
-- Using procedural SQL to check if column exists before adding
DROP PROCEDURE IF EXISTS AddBannerUrlToProfiles;
DELIMITER //
CREATE PROCEDURE AddBannerUrlToProfiles()
BEGIN
    IF NOT EXISTS (SELECT * FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'profiles' AND column_name = 'banner_url') THEN
        ALTER TABLE profiles ADD COLUMN banner_url TEXT AFTER avatar_url;
    END IF;
END //
DELIMITER ;
CALL AddBannerUrlToProfiles();
DROP PROCEDURE IF EXISTS AddBannerUrlToProfiles;

-- Ensure project_members has role column
DROP PROCEDURE IF EXISTS AddRoleToProjectMembers;
DELIMITER //
CREATE PROCEDURE AddRoleToProjectMembers()
BEGIN
    IF NOT EXISTS (SELECT * FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'project_members' AND column_name = 'role') THEN
        ALTER TABLE project_members ADD COLUMN role VARCHAR(50) DEFAULT 'member';
    END IF;
END //
DELIMITER ;
CALL AddRoleToProjectMembers();
DROP PROCEDURE IF EXISTS AddRoleToProjectMembers;
