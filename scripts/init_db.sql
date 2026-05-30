-- Run this as the postgres superuser to set up the platform database
-- Usage: psql -U postgres -f init_db.sql

-- Create database if it doesn't exist
SELECT 'CREATE DATABASE platform_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'platform_db')\gexec

-- Connect to the new database and create extension
\c platform_db

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Tables are auto-created by SQLAlchemy on service startup
-- This script only ensures the database exists

\echo 'Database platform_db is ready.'
