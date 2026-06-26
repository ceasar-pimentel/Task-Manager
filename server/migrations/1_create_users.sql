-- UP Migration
CREATE TABLE users (
    id              SERIAL PRIMARY KEY,
    email           VARCHAR(255) UNIQUE NOT NULL,
    password_hash   TEXT NOT NULL,
    created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- Down Migration
DROP TABLE users;