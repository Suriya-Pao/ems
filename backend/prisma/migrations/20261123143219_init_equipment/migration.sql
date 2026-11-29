-- Baseline for the two supplied tables. Docker may have already created them.
CREATE TABLE IF NOT EXISTS app_user (
    id INTEGER PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    full_name VARCHAR(120) NOT NULL,
    role VARCHAR(30) NOT NULL
);

CREATE TABLE IF NOT EXISTS equipment (
    id INTEGER PRIMARY KEY,
    tag_no VARCHAR(30) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    location VARCHAR(60) NOT NULL,
    criticality CHAR(1) NOT NULL CHECK (criticality IN ('A', 'B', 'C')),
    next_due_date DATE NOT NULL
);
