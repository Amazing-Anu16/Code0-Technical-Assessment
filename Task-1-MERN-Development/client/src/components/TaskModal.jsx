import { useEffect, useState } from 'react';
import { AlertCircle, Loader2, Trash2, X } from 'lucide-react';
import { formatDeadlineInput } from '../utils/formatters';

function TaskModalContent({ mode, initialTask, defaultStatus, onClose, onSave, onDelete }) {
  const [form, setForm] = useState(() =>
    mode === 'edit' && initialTask
      ? {
          title: initialTask.title || '',
          description: initialTask.description || '',
          status: initialTask.status || 'todo',
          priority: initialTask.priority || 'medium',
          deadline: formatDeadlineInput(initialTask.deadline),
        }
      : {
          title: '',
          description: '',
          status: defaultStatus || 'todo',
          priority: 'medium',
          deadline: '',
        },
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape' && !saving && !deleting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [saving, deleting, onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanTitle = form.title.trim();
    if (!cleanTitle) {
      setError('Please enter a task title.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        title: cleanTitle,
        description: form.description.trim(),
        status: form.status,
        priority: form.priority,
        deadline: form.deadline ? new Date(`${form.deadline}T23:59:59`).toISOString() : null,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save task.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!initialTask?._id || !onDelete) return;
    setDeleting(true);
    setError('');
    try {
      await onDelete(initialTask._id);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not delete task.');
      setDeleting(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving && !deleting) onClose();
      }}
    >
      <div className="modal-panel">
        <div className="modal-header">
          <h3 id="task-modal-title">{mode === 'edit' ? 'Edit task' : 'Create new task'}</h3>
          <button
            type="button"
            className="btn-icon"
            onClick={onClose}
            disabled={saving || deleting}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && (
              <div className="alert alert-error" role="alert">
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{error}</span>
              </div>
            )}

            <div className="field">
              <label htmlFor="task-title" className="field-label">
                Task title
              </label>
              <input
                id="task-title"
                type="text"
                autoFocus
                maxLength={150}
                placeholder="e.g., Revise Dynamic Programming patterns"
                className="input"
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              />
            </div>

            <div className="field">
              <label htmlFor="task-desc" className="field-label">
                Description
                <span className="field-hint">Optional</span>
              </label>
              <textarea
                id="task-desc"
                maxLength={2000}
                placeholder="Add notes, resource links, or acceptance criteria…"
                className="textarea"
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              />
            </div>

            <div className="modal-row">
              <div className="field">
                <label htmlFor="task-status" className="field-label">
                  Status
                </label>
                <select
                  id="task-status"
                  className="select"
                  value={form.status}
                  onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
                >
                  <option value="todo">To Do</option>
                  <option value="in-progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="task-priority" className="field-label">
                  Priority
                </label>
                <select
                  id="task-priority"
                  className="select"
                  value={form.priority}
                  onChange={(e) => setForm((prev) => ({ ...prev, priority: e.target.value }))}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>

            <div className="field">
              <label htmlFor="task-deadline" className="field-label">
                Deadline
                <span className="field-hint">Optional</span>
              </label>
              <input
                id="task-deadline"
                type="date"
                className="input"
                value={form.deadline}
                onChange={(e) => setForm((prev) => ({ ...prev, deadline: e.target.value }))}
              />
            </div>
          </div>

          <div className="modal-footer">
            {mode === 'edit' && onDelete && (
              confirmDelete ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={handleDelete}
                    disabled={deleting}
                  >
                    {deleting ? <Loader2 size={14} className="spin" /> : 'Confirm delete'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setConfirmDelete(false)}
                    disabled={deleting}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-danger-soft btn-sm"
                  onClick={() => setConfirmDelete(true)}
                  disabled={saving || deleting}
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              )
            )}

            <div className="modal-footer-right">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
                disabled={saving || deleting}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving || deleting}>
                {saving ? (
                  <>
                    <Loader2 size={15} className="spin" />
                    Saving…
                  </>
                ) : mode === 'edit' ? (
                  'Save changes'
                ) : (
                  'Create task'
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function TaskModal(props) {
  if (!props.isOpen) return null;
  const resetKey = `${props.mode || 'create'}-${props.initialTask?._id || props.defaultStatus || 'todo'}`;
  return <TaskModalContent key={resetKey} {...props} />;
}
