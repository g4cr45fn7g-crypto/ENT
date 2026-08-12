#!/usr/bin/env node
// Импорт вопросов из JSON-файла в базу.
// Использование: npm run import-questions -- path/to/questions.json
// Формат файла: см. docs/questions-format.json
import Database from "better-sqlite3";
import fs from "fs";
import path from "path";

const file = process.argv[2];
if (!file) {
  console.error("Укажите путь к JSON-файлу: npm run import-questions -- questions.json");
  process.exit(1);
}

const data = JSON.parse(fs.readFileSync(file, "utf8"));
if (!Array.isArray(data)) {
  console.error("Ожидается массив вопросов");
  process.exit(1);
}

const db = new Database(path.join(process.cwd(), "data", "ent.db"));
const subjects = new Set(db.prepare("SELECT id FROM subjects").all().map((s) => s.id));
const ins = db.prepare(
  `INSERT INTO questions (subject, topic_ru, topic_kk, text_ru, text_kk, options_ru, options_kk, correct)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
);

let ok = 0;
let skipped = 0;
const tx = db.transaction(() => {
  for (const q of data) {
    const valid =
      q &&
      subjects.has(q.subject) &&
      q.topic?.ru && q.topic?.kk &&
      q.text?.ru && q.text?.kk &&
      Array.isArray(q.options?.ru) && q.options.ru.length === 5 &&
      Array.isArray(q.options?.kk) && q.options.kk.length === 5 &&
      Number.isInteger(q.correct) && q.correct >= 0 && q.correct <= 4;
    if (!valid) {
      skipped++;
      continue;
    }
    ins.run(
      q.subject, q.topic.ru, q.topic.kk, q.text.ru, q.text.kk,
      JSON.stringify(q.options.ru), JSON.stringify(q.options.kk), q.correct
    );
    ok++;
  }
});
tx();
console.log(`Импортировано: ${ok}, пропущено (невалидные): ${skipped}`);
