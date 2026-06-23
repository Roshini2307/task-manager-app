import { useState } from 'react';
import './TaskCard.css';

const PRIORITY_LABEL = { low: 'Low', medium: 'Medium', high: 'High' };

function formatDueDate(dueDate) {
  if (!dueDate) return null;
  const date = new Date(dueDate);
  const now = new Date();
  const isOverdue = date < now;
  const formatted = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return { formatted, isOverdue };
}

export default function TaskCard({ task, onEdit, onDelete, onStatusChange }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const due = formatDueDate(task.dueDate);

  return (
    <div className="task-card" data-priority={task.priority}>
      <div className="task-card-top">
        <span className={`task-priority-tag priority-${task.priority}`}>
          {PRIORITY_LABEL[task.priority]}
        </span>
        <div className="task-card-menu">
          <button
            type="button"
            className="task-card-menu-btn"
            aria-label="Task options"
            onClick={() => setMenuOpen((v) => !v)}
            onBlur={() => setTimeout(() => setMenuOpen(false), 120)}
          >
            ⋯
          </button>
          {menuOpen && (
            <div className="task-card-menu-dropdown">
              <button type="button" onClick={() => onEdit(task)}>
                Edit
              </button>
              <button type="button" className="danger" onClick={() => onDelete(task.id)}>
                Delete
              </button>
            </div>
          )}
        </div>
      </div>

      <h3 className="task-card-title">{task.title}</h3>
      {task.description && <p className="task-card-desc">{task.description}</p>}

      <div className="task-card-footer">
        {due && (
          <span className={`task-due ${due.isOverdue && task.status !== 'done' ? 'overdue' : ''}`}>
            {due.isOverdue && task.status !== 'done' ? 'Overdue · ' : 'Due '}
            {due.formatted}
          </span>
        )}
        <select
          className="task-status-select"
          value={task.status}
          onChange={(e) => onStatusChange(task.id, e.target.value)}
          aria-label="Change task status"
        >
          <option value="todo">To do</option>
          <option value="in_progress">In progress</option>
          <option value="done">Done</option>
        </select>
      </div>
    </div>
  );
}
