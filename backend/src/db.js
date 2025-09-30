import initSqlJs from 'sql.js';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const defaultDbPath = path.resolve(__dirname, '..', 'data', 'todos.sqlite');
const configuredPath = process.env.DATABASE_PATH
  ? path.resolve(__dirname, '..', process.env.DATABASE_PATH)
  : defaultDbPath;
const dbDir = path.dirname(configuredPath);

const SQLPromise = initSqlJs({
  locateFile: (file) => path.resolve(__dirname, '..', 'node_modules', 'sql.js', 'dist', file)
});

let databasePromise;

async function getDatabase() {
  if (!databasePromise) {
    databasePromise = (async () => {
      const SQL = await SQLPromise;
      await fs.mkdir(dbDir, { recursive: true });

      let fileBuffer;
      try {
        fileBuffer = await fs.readFile(configuredPath);
      } catch (error) {
        if (error.code !== 'ENOENT') {
          throw error;
        }
      }

      const db = fileBuffer ? new SQL.Database(fileBuffer) : new SQL.Database();
      db.run(`
        CREATE TABLE IF NOT EXISTS todos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          completed INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
      `);

      return db;
    })();
  }

  return databasePromise;
}

async function persistDatabase(db) {
  const data = db.export();
  await fs.writeFile(configuredPath, Buffer.from(data));
}

export async function listTodos({ filter }) {
  const db = await getDatabase();
  let query = 'SELECT id, title, completed, created_at FROM todos';
  if (filter === 'active') {
    query += ' WHERE completed = 0';
  } else if (filter === 'completed') {
    query += ' WHERE completed = 1';
  }
  query += ' ORDER BY created_at DESC, id DESC';

  const statement = db.prepare(query);
  const todos = [];
  while (statement.step()) {
    todos.push(mapRow(statement.getAsObject()));
  }
  statement.free();
  return todos;
}

export async function createTodo({ title }) {
  const db = await getDatabase();
  db.run('INSERT INTO todos (title, completed) VALUES (?, 0)', [title]);
  const idResult = db.exec('SELECT last_insert_rowid() AS id');
  await persistDatabase(db);
  const id = idResult[0]?.values?.[0]?.[0];
  return id ? getTodo(id) : null;
}

export async function getTodo(id) {
  const db = await getDatabase();
  const statement = db.prepare(
    'SELECT id, title, completed, created_at FROM todos WHERE id = ?'
  );
  statement.bind([id]);
  const todo = statement.step() ? mapRow(statement.getAsObject()) : null;
  statement.free();
  return todo;
}

export async function updateTodo(id, { title, completed }) {
  const existing = await getTodo(id);
  if (!existing) {
    return null;
  }

  const db = await getDatabase();
  const nextTitle = typeof title === 'string' && title.length ? title : existing.title;
  const nextCompleted =
    typeof completed === 'boolean' ? (completed ? 1 : 0) : existing.completed ? 1 : 0;

  db.run('UPDATE todos SET title = ?, completed = ? WHERE id = ?', [
    nextTitle,
    nextCompleted,
    id
  ]);

  if (db.getRowsModified() > 0) {
    await persistDatabase(db);
  }

  return getTodo(id);
}

export async function deleteTodo(id) {
  const db = await getDatabase();
  db.run('DELETE FROM todos WHERE id = ?', [id]);
  const removed = db.getRowsModified() > 0;
  if (removed) {
    await persistDatabase(db);
  }
  return removed;
}

const mapRow = (row) => ({
  id: row.id,
  title: row.title,
  completed: Boolean(row.completed),
  createdAt: row.created_at
});