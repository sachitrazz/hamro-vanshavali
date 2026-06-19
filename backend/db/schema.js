// Multi-tenant schema. Each "family" is a tenant (one subdomain). Every other
// table carries family_id and cascades on tenant deletion, so data is isolated.
const pool = require("./pool");

const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS families (
    id INT AUTO_INCREMENT PRIMARY KEY,
    subdomain VARCHAR(63) NOT NULL UNIQUE,
    family_name VARCHAR(255) NOT NULL,
    description TEXT,
    total_generations INT NOT NULL DEFAULT 0,
    total_members INT NOT NULL DEFAULT 0,
    logo_url VARCHAR(512),
    favicon_url VARCHAR(512),
    contact_email VARCHAR(255),
    contact_phone VARCHAR(64),
    visibility JSON,
    contributors JSON,
    hero_slides JSON,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    family_id INT NOT NULL,
    username VARCHAR(128) NOT NULL,
    email VARCHAR(255) NOT NULL DEFAULT '',
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin','editor') NOT NULL DEFAULT 'editor',
    is_master TINYINT(1) NOT NULL DEFAULT 0,
    display_name VARCHAR(255) NOT NULL DEFAULT '',
    photo_url VARCHAR(512) NOT NULL DEFAULT '',
    bio TEXT,
    phone VARCHAR(64) NOT NULL DEFAULT '',
    reset_token_hash VARCHAR(128),
    reset_token_expiry BIGINT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_users_family_username (family_id, username),
    KEY idx_users_family (family_id),
    CONSTRAINT fk_users_family FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  // member id stays per-family (matches the existing 1..N ids); the full Person
  // is kept in `data` JSON so the API contract is byte-identical, with key
  // columns pulled out for tree queries.
  `CREATE TABLE IF NOT EXISTS members (
    family_id INT NOT NULL,
    id INT NOT NULL,
    father_id INT NULL,
    generation_level INT NOT NULL DEFAULT 1,
    data JSON NOT NULL,
    PRIMARY KEY (family_id, id),
    KEY idx_members_father (family_id, father_id),
    CONSTRAINT fk_members_family FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS news (
    family_id INT NOT NULL PRIMARY KEY,
    posts JSON NOT NULL,
    events JSON NOT NULL,
    CONSTRAINT fk_news_family FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS audit_log (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    family_id INT NOT NULL,
    at DATETIME NOT NULL,
    actor_id INT NULL,
    actor_username VARCHAR(128) NOT NULL DEFAULT 'unknown',
    action VARCHAR(64) NOT NULL,
    detail VARCHAR(512) NOT NULL DEFAULT '',
    ip VARCHAR(64) NOT NULL DEFAULT '',
    KEY idx_audit_family_at (family_id, at),
    CONSTRAINT fk_audit_family FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
];

async function ensureSchema() {
  for (const sql of STATEMENTS) {
    await pool.query(sql);
  }
}

module.exports = { ensureSchema };
