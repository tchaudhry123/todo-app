export type Todo = {
  id: number;
  title: string;
  completed: boolean;
  createdAt: string;
};

export type TodoFilter = 'all' | 'active' | 'completed';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export async function fetchTodos(filter: TodoFilter): Promise<Todo[]> {
  const url = new URL('/todos', API_URL);
  if (filter && filter !== 'all') {
    url.searchParams.set('filter', filter);
  }
  const response = await fetch(url);
  await ensureOk(response);
  return response.json();
}

export async function createTodo(title: string): Promise<Todo> {
  const response = await fetch(`${API_URL}/todos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title })
  });
  await ensureOk(response);
  return response.json();
}

export async function updateTodo(id: number, payload: Partial<Pick<Todo, 'title' | 'completed'>>): Promise<Todo> {
  const response = await fetch(`${API_URL}/todos/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  await ensureOk(response);
  return response.json();
}

export async function deleteTodo(id: number): Promise<void> {
  const response = await fetch(`${API_URL}/todos/${id}`, { method: 'DELETE' });
  await ensureOk(response);
}

async function ensureOk(response: Response) {
  if (!response.ok) {
    let message = response.statusText;
    try {
      const data = await response.json();
      message = (data && data.error) || message;
    } catch (error) {
      // ignore json parse errors
    }
    throw new Error(message || 'Request failed');
  }
}