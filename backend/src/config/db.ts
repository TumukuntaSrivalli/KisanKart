import mysql, { Pool, PoolConnection, RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import fs from 'fs';
import path from 'path';

export let isDbReady = false;

export const pool: Pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'root',
  database: process.env.DB_NAME || 'kisankart',
  waitForConnections: true,
  connectionLimit: 10,
  multipleStatements: true,
  allowPublicKeyRetrieval: true,
});

export async function query<T = RowDataPacket[]>(sql: string, params: unknown[] = []): Promise<T> {
  const [rows] = await pool.query(sql, params as any[]);
  return rows as T;
}

export async function execute(sql: string, params: unknown[] = []): Promise<ResultSetHeader> {
  const [result] = await pool.execute<ResultSetHeader>(sql, params as any[]);
  return result;
}

export async function withTransaction<T>(fn: (conn: PoolConnection) => Promise<T>): Promise<T> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const res = await fn(conn);
    await conn.commit();
    return res;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export function parseJson<T>(val: unknown, fallback: T): T {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val) as T;
    } catch {
      return fallback;
    }
  }
  return val as T;
}

export async function initDatabase() {
  const dbName = process.env.DB_NAME || 'kisankart';
  const bootstrapConn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'root',
    multipleStatements: true,
    allowPublicKeyRetrieval: true,
  });

  try {
    await bootstrapConn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\`;`);
    await bootstrapConn.query(`USE \`${dbName}\`;`);
    const schemaPath = path.join(process.cwd(), 'database', 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      const sql = fs.readFileSync(schemaPath, 'utf8');
      await bootstrapConn.query(sql);
    }
    isDbReady = true;
  } finally {
    await bootstrapConn.end();
  }
}
