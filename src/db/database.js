import initSqlJs from 'sql.js';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dbPath = join(__dirname, '../../photos.db');

let db = null;

export async function initDb() {
  if (db) return db;
  
  const SQL = await initSqlJs();
  
  // 加载已有数据库或创建新的
  if (existsSync(dbPath)) {
    const buffer = readFileSync(dbPath);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }
  
  // 初始化表
  db.run(`
    CREATE TABLE IF NOT EXISTS photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      filepath TEXT NOT NULL,
      thumbnail TEXT,
      make TEXT,
      model TEXT,
      exposure_time TEXT,
      f_number TEXT,
      iso INTEGER,
      focal_length TEXT,
      date_taken TEXT,
      year INTEGER,
      month INTEGER,
      latitude REAL,
      longitude REAL,
      location_name TEXT,
      width INTEGER,
      height INTEGER,
      file_size INTEGER,
      tags TEXT,
      category TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  db.run(`CREATE INDEX IF NOT EXISTS idx_date_taken ON photos(date_taken)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_category ON photos(category)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_year ON photos(year)`);
  
  saveDb();
  return db;
}

export function saveDb() {
  if (!db) return;
  const data = db.export();
  const buffer = Buffer.from(data);
  writeFileSync(dbPath, buffer);
}

export function getDb() {
  return db;
}

export default { initDb, saveDb, getDb };