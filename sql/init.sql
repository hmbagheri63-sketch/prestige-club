-- PostgreSQL schema for Prestige Club user matching service

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'education_level') THEN
    CREATE TYPE education_level AS ENUM (
      'high_school',
      'bachelor',
      'master',
      'phd',
      'other'
    );
  END IF;
END$$;

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  age integer NOT NULL CHECK (age >= 0),
  city text NOT NULL,
  education_level education_level NOT NULL,
  goals text[] NOT NULL DEFAULT ARRAY[]::text[],
  score_selfgrowth integer NOT NULL CHECK (score_selfgrowth BETWEEN 0 AND 100),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_users_city ON users (city);
CREATE INDEX IF NOT EXISTS idx_users_age ON users (age);
CREATE INDEX IF NOT EXISTS idx_users_score_selfgrowth ON users (score_selfgrowth);
CREATE INDEX IF NOT EXISTS idx_users_goals_gin ON users USING gin (goals);
