import pg from 'pg';

const { Pool } = pg;

export function initDb() {
  const connectionString = process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/prestige_club';
  const pool = new Pool({ connectionString });
  return pool;
}
