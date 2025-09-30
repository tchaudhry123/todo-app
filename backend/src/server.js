import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import {
  createTodo,
  deleteTodo,
  listTodos,
  updateTodo
} from './db.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = Number(process.env.PORT) || 4000;

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/todos', async (req, res, next) => {
  try {
    const filter = typeof req.query.filter === 'string' ? req.query.filter.toLowerCase() : undefined;
    const todos = await listTodos({ filter });
    res.json(todos);
  } catch (error) {
    next(error);
  }
});

app.post('/todos', async (req, res, next) => {
  try {
    const title = formatTitle(req.body?.title);
    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }

    const todo = await createTodo({ title });
    if (!todo) {
      return res.status(500).json({ error: "Could not create todo" });
    }
    res.status(201).json(todo);
  } catch (error) {
    next(error);
  }
});

app.put('/todos/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid id' });
    }

    const title = formatTitle(req.body?.title);
    const completed = typeof req.body?.completed === 'boolean' ? req.body.completed : undefined;

    if (!title || typeof completed !== 'boolean') {
      return res.status(400).json({ error: 'Title and completed must be provided' });
    }

    const updated = await updateTodo(id, { title, completed });
    if (!updated) {
      return res.status(404).json({ error: 'Todo not found' });
    }

    res.json(updated);
  } catch (error) {
    next(error);
  }
});

app.patch('/todos/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid id' });
    }

    const payload = {};
    if (typeof req.body?.title === 'string') {
      const title = formatTitle(req.body.title);
      if (!title) {
        return res.status(400).json({ error: 'Title cannot be empty' });
      }
      payload.title = title;
    }
    if (typeof req.body?.completed === 'boolean') {
      payload.completed = req.body.completed;
    }

    if (!payload.title && typeof payload.completed === 'undefined') {
      return res.status(400).json({ error: 'Nothing to update' });
    }

    const updated = await updateTodo(id, payload);
    if (!updated) {
      return res.status(404).json({ error: 'Todo not found' });
    }

    res.json(updated);
  } catch (error) {
    next(error);
  }
});

app.delete('/todos/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid id' });
    }

    const removed = await deleteTodo(id);
    if (!removed) {
      return res.status(404).json({ error: 'Todo not found' });
    }

    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Unexpected server error' });
});

app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});

function formatTitle(rawTitle) {
  if (typeof rawTitle !== 'string') return '';
  const trimmed = rawTitle.trim();
  return trimmed.length ? trimmed : '';
}

function parseId(raw) {
  const id = Number.parseInt(raw, 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}