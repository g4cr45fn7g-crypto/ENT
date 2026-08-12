import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { QUESTIONS, SUBJECTS } from "./seed-data";

const DATA_DIR = path.join(process.cwd(), "data");

let _db: Database.Database | null = null;

export function db(): Database.Database {
  if (_db) return _db;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  _db = new Database(path.join(DATA_DIR, "ent.db"));
  _db.pragma("journal_mode = WAL");
  migrate(_db);
  seed(_db);
  return _db;
}

function migrate(d: Database.Database) {
  d.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      goal_score INTEGER DEFAULT 120,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS subjects (
      id TEXT PRIMARY KEY,
      name_ru TEXT NOT NULL,
      name_kk TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('mandatory','profile'))
    );
    CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subject TEXT NOT NULL REFERENCES subjects(id),
      topic_ru TEXT NOT NULL,
      topic_kk TEXT NOT NULL,
      text_ru TEXT NOT NULL,
      text_kk TEXT NOT NULL,
      options_ru TEXT NOT NULL,
      options_kk TEXT NOT NULL,
      correct INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      kind TEXT NOT NULL CHECK (kind IN ('practice','mock')),
      subject TEXT,
      duration_sec INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      finished_at TEXT,
      total INTEGER NOT NULL DEFAULT 0,
      correct_count INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS attempt_questions (
      attempt_id INTEGER NOT NULL REFERENCES attempts(id),
      question_id INTEGER NOT NULL REFERENCES questions(id),
      position INTEGER NOT NULL,
      answer INTEGER,
      is_correct INTEGER,
      PRIMARY KEY (attempt_id, question_id)
    );
    CREATE TABLE IF NOT EXISTS ai_reviews (
      attempt_id INTEGER NOT NULL,
      question_id INTEGER NOT NULL,
      lang TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      PRIMARY KEY (attempt_id, question_id, lang)
    );
  `);
}

function seed(d: Database.Database) {
  const count = d.prepare("SELECT COUNT(*) AS c FROM subjects").get() as { c: number };
  if (count.c > 0) return;
  const insSubj = d.prepare(
    "INSERT INTO subjects (id, name_ru, name_kk, type) VALUES (?, ?, ?, ?)"
  );
  const insQ = d.prepare(
    `INSERT INTO questions (subject, topic_ru, topic_kk, text_ru, text_kk, options_ru, options_kk, correct)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const tx = d.transaction(() => {
    for (const s of SUBJECTS) insSubj.run(s.id, s.name_ru, s.name_kk, s.type);
    for (const q of QUESTIONS) {
      insQ.run(
        q.subject,
        q.topic.ru,
        q.topic.kk,
        q.text.ru,
        q.text.kk,
        JSON.stringify(q.options.ru),
        JSON.stringify(q.options.kk),
        q.correct
      );
    }
  });
  tx();
}
