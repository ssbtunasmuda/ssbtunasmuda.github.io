-- SIM-SSB Tunas Muda Tunjungseto
-- MySQL 8.0+ / InnoDB / utf8mb4
CREATE DATABASE IF NOT EXISTS sim_ssb CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE sim_ssb;

CREATE TABLE roles (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 name VARCHAR(50) NOT NULL UNIQUE,
 description TEXT NULL
) ENGINE=InnoDB;

CREATE TABLE users (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 name VARCHAR(150) NOT NULL,
 username VARCHAR(50) NOT NULL UNIQUE,
 email VARCHAR(150) NULL UNIQUE,
 phone VARCHAR(20) NULL,
 password VARCHAR(255) NOT NULL,
 role_id BIGINT UNSIGNED NOT NULL,
 status ENUM('active','inactive') NOT NULL DEFAULT 'active',
 last_login_at DATETIME NULL,
 created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 CONSTRAINT fk_users_role FOREIGN KEY(role_id) REFERENCES roles(id)
) ENGINE=InnoDB;

CREATE TABLE age_groups (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 name VARCHAR(20) NOT NULL UNIQUE,
 min_age TINYINT UNSIGNED NULL,
 max_age TINYINT UNSIGNED NULL,
 description TEXT NULL,
 is_active BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

CREATE TABLE coaches (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 user_id BIGINT UNSIGNED NULL UNIQUE,
 full_name VARCHAR(150) NOT NULL,
 phone VARCHAR(20) NULL,
 certification VARCHAR(150) NULL,
 is_active BOOLEAN NOT NULL DEFAULT TRUE,
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE players (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 player_code VARCHAR(30) NOT NULL UNIQUE,
 full_name VARCHAR(150) NOT NULL,
 nickname VARCHAR(80) NULL,
 photo_path VARCHAR(255) NULL,
 gender ENUM('L','P') NULL,
 birth_place VARCHAR(100) NULL,
 birth_date DATE NULL,
 address TEXT NULL,
 village VARCHAR(100) NULL,
 school_name VARCHAR(150) NULL,
 school_class VARCHAR(30) NULL,
 dominant_foot ENUM('right','left','both') NULL,
 preferred_position VARCHAR(50) NULL,
 height_cm DECIMAL(5,2) NULL,
 weight_kg DECIMAL(5,2) NULL,
 joined_at DATE NOT NULL,
 status ENUM('active','inactive','left') NOT NULL DEFAULT 'active',
 created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE guardians (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 full_name VARCHAR(150) NOT NULL,
 relationship VARCHAR(30) NULL,
 phone VARCHAR(20) NOT NULL,
 alternative_phone VARCHAR(20) NULL,
 address TEXT NULL,
 created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE player_guardians (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 player_id BIGINT UNSIGNED NOT NULL,
 guardian_id BIGINT UNSIGNED NOT NULL,
 relationship VARCHAR(30) NULL,
 is_primary BOOLEAN NOT NULL DEFAULT FALSE,
 UNIQUE KEY uq_player_guardian(player_id,guardian_id),
 FOREIGN KEY(player_id) REFERENCES players(id),
 FOREIGN KEY(guardian_id) REFERENCES guardians(id)
) ENGINE=InnoDB;

CREATE TABLE player_groups (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 player_id BIGINT UNSIGNED NOT NULL,
 age_group_id BIGINT UNSIGNED NOT NULL,
 start_date DATE NOT NULL,
 end_date DATE NULL,
 is_current BOOLEAN NOT NULL DEFAULT TRUE,
 notes TEXT NULL,
 FOREIGN KEY(player_id) REFERENCES players(id),
 FOREIGN KEY(age_group_id) REFERENCES age_groups(id),
 INDEX idx_group_current(age_group_id,is_current)
) ENGINE=InnoDB;

CREATE TABLE coach_groups (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 coach_id BIGINT UNSIGNED NOT NULL,
 age_group_id BIGINT UNSIGNED NOT NULL,
 is_primary BOOLEAN NOT NULL DEFAULT FALSE,
 UNIQUE KEY uq_coach_group(coach_id,age_group_id),
 FOREIGN KEY(coach_id) REFERENCES coaches(id),
 FOREIGN KEY(age_group_id) REFERENCES age_groups(id)
) ENGINE=InnoDB;

CREATE TABLE training_materials (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 title VARCHAR(150) NOT NULL,
 category VARCHAR(50) NULL,
 description TEXT NULL,
 age_group_id BIGINT UNSIGNED NULL,
 created_by BIGINT UNSIGNED NULL,
 FOREIGN KEY(age_group_id) REFERENCES age_groups(id) ON DELETE SET NULL,
 FOREIGN KEY(created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE training_schedules (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 age_group_id BIGINT UNSIGNED NOT NULL,
 coach_id BIGINT UNSIGNED NULL,
 day_of_week TINYINT UNSIGNED NOT NULL,
 start_time TIME NOT NULL,
 end_time TIME NOT NULL,
 location VARCHAR(150) NULL,
 is_active BOOLEAN NOT NULL DEFAULT TRUE,
 FOREIGN KEY(age_group_id) REFERENCES age_groups(id),
 FOREIGN KEY(coach_id) REFERENCES coaches(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE training_sessions (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 schedule_id BIGINT UNSIGNED NULL,
 age_group_id BIGINT UNSIGNED NOT NULL,
 coach_id BIGINT UNSIGNED NULL,
 training_date DATE NOT NULL,
 start_time TIME NULL,
 end_time TIME NULL,
 material_id BIGINT UNSIGNED NULL,
 location VARCHAR(150) NULL,
 notes TEXT NULL,
 status ENUM('planned','completed','cancelled') NOT NULL DEFAULT 'planned',
 FOREIGN KEY(schedule_id) REFERENCES training_schedules(id) ON DELETE SET NULL,
 FOREIGN KEY(age_group_id) REFERENCES age_groups(id),
 FOREIGN KEY(coach_id) REFERENCES coaches(id) ON DELETE SET NULL,
 FOREIGN KEY(material_id) REFERENCES training_materials(id) ON DELETE SET NULL,
 INDEX idx_session_date(training_date,age_group_id)
) ENGINE=InnoDB;

CREATE TABLE attendance (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 session_id BIGINT UNSIGNED NOT NULL,
 player_id BIGINT UNSIGNED NOT NULL,
 status ENUM('present','permission','sick','absent') NOT NULL,
 is_late BOOLEAN NOT NULL DEFAULT FALSE,
 notes TEXT NULL,
 recorded_by BIGINT UNSIGNED NULL,
 updated_by BIGINT UNSIGNED NULL,
 created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY uq_session_player(session_id,player_id),
 FOREIGN KEY(session_id) REFERENCES training_sessions(id),
 FOREIGN KEY(player_id) REFERENCES players(id),
 FOREIGN KEY(recorded_by) REFERENCES users(id) ON DELETE SET NULL,
 FOREIGN KEY(updated_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE assessment_categories (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 name VARCHAR(50) NOT NULL UNIQUE,
 description TEXT NULL,
 sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE assessment_indicators (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 category_id BIGINT UNSIGNED NOT NULL,
 name VARCHAR(100) NOT NULL,
 description TEXT NULL,
 weight DECIMAL(5,2) NOT NULL DEFAULT 1,
 age_group_id BIGINT UNSIGNED NULL,
 is_active BOOLEAN NOT NULL DEFAULT TRUE,
 FOREIGN KEY(category_id) REFERENCES assessment_categories(id),
 FOREIGN KEY(age_group_id) REFERENCES age_groups(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE assessment_periods (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 name VARCHAR(100) NOT NULL,
 start_date DATE NOT NULL,
 end_date DATE NOT NULL,
 period_type ENUM('monthly','quarterly') NOT NULL,
 status ENUM('open','closed') NOT NULL DEFAULT 'open'
) ENGINE=InnoDB;

CREATE TABLE player_assessments (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 player_id BIGINT UNSIGNED NOT NULL,
 indicator_id BIGINT UNSIGNED NOT NULL,
 period_id BIGINT UNSIGNED NOT NULL,
 score TINYINT UNSIGNED NOT NULL,
 notes TEXT NULL,
 assessed_by BIGINT UNSIGNED NULL,
 assessed_at DATETIME NOT NULL,
 UNIQUE KEY uq_player_indicator_period(player_id,indicator_id,period_id),
 CHECK(score BETWEEN 1 AND 5),
 FOREIGN KEY(player_id) REFERENCES players(id),
 FOREIGN KEY(indicator_id) REFERENCES assessment_indicators(id),
 FOREIGN KEY(period_id) REFERENCES assessment_periods(id),
 FOREIGN KEY(assessed_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE assessment_notes (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 player_id BIGINT UNSIGNED NOT NULL,
 period_id BIGINT UNSIGNED NOT NULL,
 strengths TEXT NULL,
 weaknesses TEXT NULL,
 development TEXT NULL,
 coach_notes TEXT NULL,
 created_by BIGINT UNSIGNED NULL,
 FOREIGN KEY(player_id) REFERENCES players(id),
 FOREIGN KEY(period_id) REFERENCES assessment_periods(id),
 FOREIGN KEY(created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE monthly_recommendations (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 player_id BIGINT UNSIGNED NOT NULL,
 period_id BIGINT UNSIGNED NOT NULL,
 category ENUM('maintain','improve','attention','potential') NOT NULL,
 focus_area VARCHAR(150) NOT NULL,
 recommendation TEXT NOT NULL,
 parent_message TEXT NULL,
 created_by BIGINT UNSIGNED NULL,
 status ENUM('draft','submitted','approved') NOT NULL DEFAULT 'draft',
 created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(player_id) REFERENCES players(id),
 FOREIGN KEY(period_id) REFERENCES assessment_periods(id),
 FOREIGN KEY(created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE report_periods (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 name VARCHAR(100) NOT NULL,
 start_date DATE NOT NULL,
 end_date DATE NOT NULL,
 status ENUM('open','reviewing','published') NOT NULL DEFAULT 'open'
) ENGINE=InnoDB;

CREATE TABLE player_reports (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 report_number VARCHAR(50) NOT NULL UNIQUE,
 player_id BIGINT UNSIGNED NOT NULL,
 report_period_id BIGINT UNSIGNED NOT NULL,
 attendance_percentage DECIMAL(5,2) NULL,
 technical_score DECIMAL(4,2) NULL,
 physical_score DECIMAL(4,2) NULL,
 tactical_score DECIMAL(4,2) NULL,
 mental_score DECIMAL(4,2) NULL,
 character_score DECIMAL(4,2) NULL,
 overall_summary TEXT NULL,
 next_target TEXT NULL,
 coach_id BIGINT UNSIGNED NULL,
 approved_by BIGINT UNSIGNED NULL,
 approved_at DATETIME NULL,
 pdf_path VARCHAR(255) NULL,
 published_at DATETIME NULL,
 status ENUM('draft','reviewing','approved','published') NOT NULL DEFAULT 'draft',
 FOREIGN KEY(player_id) REFERENCES players(id),
 FOREIGN KEY(report_period_id) REFERENCES report_periods(id),
 FOREIGN KEY(coach_id) REFERENCES coaches(id) ON DELETE SET NULL,
 FOREIGN KEY(approved_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE report_deliveries (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 report_id BIGINT UNSIGNED NOT NULL,
 guardian_id BIGINT UNSIGNED NOT NULL,
 phone_number VARCHAR(20) NOT NULL,
 sent_at DATETIME NULL,
 sent_by BIGINT UNSIGNED NULL,
 status ENUM('pending','sent','failed') NOT NULL DEFAULT 'pending',
 notes TEXT NULL,
 FOREIGN KEY(report_id) REFERENCES player_reports(id),
 FOREIGN KEY(guardian_id) REFERENCES guardians(id),
 FOREIGN KEY(sent_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE fee_types (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 name VARCHAR(100) NOT NULL,
 description TEXT NULL,
 is_recurring BOOLEAN NOT NULL DEFAULT FALSE,
 is_active BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

CREATE TABLE fee_rules (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 fee_type_id BIGINT UNSIGNED NOT NULL,
 age_group_id BIGINT UNSIGNED NULL,
 amount DECIMAL(15,2) NOT NULL,
 effective_from DATE NOT NULL,
 effective_until DATE NULL,
 is_active BOOLEAN NOT NULL DEFAULT TRUE,
 FOREIGN KEY(fee_type_id) REFERENCES fee_types(id),
 FOREIGN KEY(age_group_id) REFERENCES age_groups(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE player_bills (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 bill_number VARCHAR(50) NOT NULL UNIQUE,
 player_id BIGINT UNSIGNED NOT NULL,
 fee_type_id BIGINT UNSIGNED NOT NULL,
 period_month TINYINT UNSIGNED NULL,
 period_year YEAR NULL,
 amount DECIMAL(15,2) NOT NULL,
 due_date DATE NULL,
 status ENUM('unpaid','partial','paid','waived') NOT NULL DEFAULT 'unpaid',
 notes TEXT NULL,
 FOREIGN KEY(player_id) REFERENCES players(id),
 FOREIGN KEY(fee_type_id) REFERENCES fee_types(id)
) ENGINE=InnoDB;

CREATE TABLE payments (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 bill_id BIGINT UNSIGNED NOT NULL,
 payment_number VARCHAR(50) NOT NULL UNIQUE,
 amount DECIMAL(15,2) NOT NULL,
 payment_date DATETIME NOT NULL,
 payment_method ENUM('cash','transfer','other') NOT NULL,
 proof_path VARCHAR(255) NULL,
 received_by BIGINT UNSIGNED NULL,
 notes TEXT NULL,
 FOREIGN KEY(bill_id) REFERENCES player_bills(id),
 FOREIGN KEY(received_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE financial_categories (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 name VARCHAR(100) NOT NULL,
 transaction_type ENUM('income','expense') NOT NULL
) ENGINE=InnoDB;

CREATE TABLE transactions (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 transaction_number VARCHAR(50) NOT NULL UNIQUE,
 category_id BIGINT UNSIGNED NOT NULL,
 transaction_type ENUM('income','expense') NOT NULL,
 amount DECIMAL(15,2) NOT NULL,
 transaction_date DATE NOT NULL,
 description TEXT NULL,
 proof_path VARCHAR(255) NULL,
 recorded_by BIGINT UNSIGNED NULL,
 FOREIGN KEY(category_id) REFERENCES financial_categories(id),
 FOREIGN KEY(recorded_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE settings (
 setting_key VARCHAR(100) PRIMARY KEY,
 setting_value TEXT NULL,
 updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE audit_logs (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 user_id BIGINT UNSIGNED NULL,
 action VARCHAR(100) NOT NULL,
 table_name VARCHAR(100) NOT NULL,
 record_id BIGINT UNSIGNED NULL,
 old_values JSON NULL,
 new_values JSON NULL,
 ip_address VARCHAR(45) NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE SET NULL,
 INDEX idx_audit_table_record(table_name,record_id)
) ENGINE=InnoDB;

INSERT INTO roles(name,description) VALUES
('super_admin','Akses penuh aplikasi'),
('admin','Administrasi pemain dan kegiatan'),
('head_coach','Monitoring pembinaan dan persetujuan rapor'),
('coach','Absensi dan evaluasi kelompok'),
('treasurer','Keuangan dan pembayaran');

INSERT INTO age_groups(name,min_age,max_age) VALUES
('U9',7,9),('U10',9,10),('U15',11,15);

INSERT INTO assessment_categories(name,sort_order) VALUES
('Teknik',1),('Fisik',2),('Taktik',3),('Mental',4),('Karakter',5);

INSERT INTO settings(setting_key,setting_value) VALUES
('club_name','SSB Tunas Muda Tunjungseto'),
('monthly_fee','0'),
('fee_status','Belum ditetapkan');
