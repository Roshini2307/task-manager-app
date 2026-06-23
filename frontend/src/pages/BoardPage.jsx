import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { taskApi } from '../api/client';
import { useTaskSocket } from '../hooks/useTaskSocket';
import TaskCard from '../components/TaskCard';
import TaskFormModal from '../components/TaskFormModal';
import './BoardPage.css';

const COLUMNS = [
  { key: 'todo', label: 'To do' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'done', label: 'Done' },
];

export default function BoardPage() {
  const { user, logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const { data } = await taskApi.list();
      setTasks(data.tasks);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  // Real-time sync: merge incoming socket events into local state idempotently,
  // so updates from other tabs/devices (or this tab's own round-trip) stay in sync
  // without creating duplicates or flicker.
  const handleCreated = useCallback((task) => {
    setTasks((prev) => (prev.some((t) => t.id === task.id) ? prev : [task, ...prev]));
  }, []);

  const handleUpdated = useCallback((task) => {
    setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)));
  }, []);

  const handleDeleted = useCallback((id) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const { connected } = useTaskSocket({
    onCreated: handleCreated,
    onUpdated: handleUpdated,
    onDeleted: handleDeleted,
  });

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesSearch =
        !search.trim() ||
        task.title.toLowerCase().includes(search.toLowerCase()) ||
        task.description.toLowerCase().includes(search.toLowerCase());
      const matchesPriority = priorityFilter === 'all' || task.priority === priorityFilter;
      return matchesSearch && matchesPriority;
    });
  }, [tasks, search, priorityFilter]);

  const tasksByStatus = useMemo(() => {
    const grouped = { todo: [], in_progress: [], done: [] };
    for (const task of filteredTasks) {
      grouped[task.status]?.push(task);
    }
    return grouped;
  }, [filteredTasks]);

  function openCreateModal() {
    setEditingTask(null);
    setModalOpen(true);
  }

  function openEditModal(task) {
    setEditingTask(task);
    setModalOpen(true);
  }

  async function handleFormSubmit(formData) {
    if (editingTask) {
      const { data } = await taskApi.update(editingTask.id, formData);
      handleUpdated(data.task);
    } else {
      const { data } = await taskApi.create(formData);
      handleCreated(data.task);
    }
    setModalOpen(false);
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this task? This cannot be undone.')) return;
    try {
      await taskApi.remove(id);
      handleDeleted(id);
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleStatusChange(id, status) {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    // Optimistic update for instant feedback; the socket event will reconcile.
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
    try {
      const { data } = await taskApi.update(id, { status });
      handleUpdated(data.task);
    } catch (err) {
      setTasks((prev) => prev.map((t) => (t.id === id ? task : t)));
      alert(err.message);
    }
  }

  const counts = {
    total: tasks.length,
    done: tasks.filter((t) => t.status === 'done').length,
  };

  return (
    <div className="board-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="sidebar-brand-mark">⌗</span>
          <span className="sidebar-brand-name">Tasklane</span>
        </div>

        <nav className="sidebar-nav">
          <span className="sidebar-nav-item active">All tasks</span>
        </nav>

        <div className="sidebar-stats">
          <div className="sidebar-stat">
            <span className="sidebar-stat-value">{counts.total}</span>
            <span className="sidebar-stat-label">Total tasks</span>
          </div>
          <div className="sidebar-stat">
            <span className="sidebar-stat-value">{counts.done}</span>
            <span className="sidebar-stat-label">Completed</span>
          </div>
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">{user?.name?.[0]?.toUpperCase() || '?'}</div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">{user?.name}</span>
              <span className="sidebar-user-email">{user?.email}</span>
            </div>
          </div>
          <button type="button" className="sidebar-logout" onClick={logout}>
            Log out
          </button>
        </div>
      </aside>

      <main className="board-main">
        <header className="board-header">
          <div>
            <h1>Your tasks</h1>
            <div className="board-live-indicator">
              <span className={`live-dot ${connected ? 'live' : 'offline'}`} />
              {connected ? 'Live updates on' : 'Reconnecting…'}
            </div>
          </div>
          <button type="button" className="board-new-btn" onClick={openCreateModal}>
            + New task
          </button>
        </header>

        <div className="board-toolbar">
          <input
            type="search"
            placeholder="Search tasks…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="board-search"
          />
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="board-filter"
          >
            <option value="all">All priorities</option>
            <option value="high">High priority</option>
            <option value="medium">Medium priority</option>
            <option value="low">Low priority</option>
          </select>
        </div>

        {loadError && (
          <div className="board-error">
            {loadError}{' '}
            <button type="button" onClick={loadTasks}>
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="board-loading">Loading tasks…</div>
        ) : (
          <div className="board-columns">
            {COLUMNS.map((col) => (
              <section key={col.key} className="board-column">
                <div className="board-column-header">
                  <h2>{col.label}</h2>
                  <span className="board-column-count">{tasksByStatus[col.key].length}</span>
                </div>
                <div className="board-column-body">
                  {tasksByStatus[col.key].length === 0 ? (
                    <p className="board-column-empty">
                      {col.key === 'todo'
                        ? 'Add a task to get started.'
                        : col.key === 'in_progress'
                        ? 'Nothing in progress right now.'
                        : 'Nothing completed yet.'}
                    </p>
                  ) : (
                    tasksByStatus[col.key].map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        onEdit={openEditModal}
                        onDelete={handleDelete}
                        onStatusChange={handleStatusChange}
                      />
                    ))
                  )}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      <TaskFormModal
        open={modalOpen}
        initialTask={editingTask}
        onClose={() => setModalOpen(false)}
        onSubmit={handleFormSubmit}
      />
    </div>
  );
}
