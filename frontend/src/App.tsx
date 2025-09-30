import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import './App.css';
import type { Todo, TodoFilter } from './api';
import { createTodo, deleteTodo, fetchTodos, updateTodo } from './api';

const FILTER_OPTIONS: { label: string; value: TodoFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Active', value: 'active' },
  { label: 'Completed', value: 'completed' }
];

function App() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [filter, setFilter] = useState<TodoFilter>('all');
  const [newTodo, setNewTodo] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTodos = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchTodos(filter);
      setTodos(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load todos');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadTodos();
  }, [loadTodos]);

  const activeCount = useMemo(() => todos.filter((todo) => !todo.completed).length, [todos]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const title = newTodo.trim();
    if (!title) return;
    try {
      await createTodo(title);
      setNewTodo('');
      setError(null);
      await loadTodos();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add todo');
    }
  };

  const handleToggle = async (todo: Todo) => {
    try {
      await updateTodo(todo.id, { completed: !todo.completed });
      setError(null);
      await loadTodos();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update todo');
    }
  };

  const startEditing = (todo: Todo) => {
    setEditingId(todo.id);
    setEditingTitle(todo.title);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditingTitle('');
  };

  const handleEditSubmit = async (todo: Todo) => {
    const title = editingTitle.trim();
    if (!title) {
      setError('Title cannot be empty');
      return;
    }
    try {
      await updateTodo(todo.id, { title });
      setError(null);
      cancelEditing();
      await loadTodos();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update todo');
    }
  };

  const handleDelete = async (todo: Todo) => {
    try {
      await deleteTodo(todo.id);
      setError(null);
      await loadTodos();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete todo');
    }
  };

  return (
    <div className="app">
      <header className="app__header">
        <h1>Todos</h1>
      </header>

      <section className="app__controls">
        <form className="todo-form" onSubmit={handleSubmit}>
          <input
            aria-label="Add new todo"
            autoComplete="off"
            placeholder="What needs to be done?"
            value={newTodo}
            onChange={(event) => setNewTodo(event.target.value)}
          />
          <button type="submit">Add</button>
        </form>

        <div className="filters" role="radiogroup" aria-label="Filter todos">
          {FILTER_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={option.value === filter ? 'active' : ''}
              onClick={() => setFilter(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </section>

      <section className="app__status">
        <span>{activeCount} active</span>
        {loading && <span className="status status--loading">Loading...</span>}
        {error && <span className="status status--error">{error}</span>}
      </section>

      <ul className="todo-list">
        {todos.map((todo) => (
          <li key={todo.id} className={todo.completed ? 'completed' : ''}>
            <label className="todo-item">
              <input
                type="checkbox"
                checked={todo.completed}
                onChange={() => handleToggle(todo)}
              />

              {editingId === todo.id ? (
                <input
                  className="todo-item__edit"
                  value={editingTitle}
                  onChange={(event) => setEditingTitle(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      handleEditSubmit(todo);
                    } else if (event.key === 'Escape') {
                      cancelEditing();
                    }
                  }}
                  autoFocus
                />
              ) : (
                <span className="todo-item__title">{todo.title}</span>
              )}
            </label>

            <div className="todo-item__actions">
              {editingId === todo.id ? (
                <>
                  <button type="button" onClick={() => handleEditSubmit(todo)}>
                    Save
                  </button>
                  <button type="button" onClick={cancelEditing}>
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <button type="button" onClick={() => startEditing(todo)}>
                    Edit
                  </button>
                  <button type="button" onClick={() => handleDelete(todo)}>
                    Delete
                  </button>
                </>
              )}
            </div>
          </li>
        ))}

        {!loading && todos.length === 0 && (
          <li className="empty-state">Nothing to show yet. Add your first todo!</li>
        )}
      </ul>
    </div>
  );
}

export default App;