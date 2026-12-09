\set ON_ERROR_STOP on

SELECT 'CREATE ROLE app03 LOGIN'
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app03') \gexec

SELECT 'CREATE DATABASE ti3062_03'
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'ti3062_03') \gexec

\connect ti3062_03

BEGIN;
REVOKE CONNECT, TEMPORARY ON DATABASE ti3062_03 FROM PUBLIC;
GRANT CONNECT ON DATABASE ti3062_03 TO app03;

CREATE SCHEMA IF NOT EXISTS mesa;
REVOKE USAGE, CREATE ON SCHEMA public FROM app03, PUBLIC;
GRANT USAGE ON SCHEMA mesa TO app03;

CREATE TABLE IF NOT EXISTS mesa.categories (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name text UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS mesa.tickets (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    category_id integer NOT NULL REFERENCES mesa.categories (id),
    subject text NOT NULL CHECK (length(subject) BETWEEN 1 AND 100),
    description text NOT NULL CHECK (length(description) BETWEEN 1 AND 600),
    created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO mesa.categories (name)
VALUES ('Accesos'), ('Equipos'), ('Red'), ('Software')
ON CONFLICT (name) DO NOTHING;

GRANT SELECT ON mesa.categories, mesa.tickets TO app03;
GRANT INSERT (category_id, subject, description) ON mesa.tickets TO app03;
COMMIT;
