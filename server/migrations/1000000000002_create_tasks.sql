-- Up Migration 
CREATE TABLE tasks (
    id          SERIAL PRIMARY KEY,
    user_id     INT REFERENCES users(id) ON DELETE CASCADE,
    title       TEXT NOT NULL,
    description TEXT, 
    status      VARCHAR(20) DEFAULT 'todo',
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Down Migration
DROP TABLE tasks;