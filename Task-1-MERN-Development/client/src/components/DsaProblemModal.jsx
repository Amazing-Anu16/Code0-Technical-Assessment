import { useEffect, useState } from 'react';
import { AlertCircle, Loader2, Trash2, X } from 'lucide-react';

export const DSA_PLATFORMS = ['LeetCode', 'GFG', 'Codeforces', 'CodeChef', 'InterviewBit', 'Custom'];
export const DSA_TOPICS = [
  'Arrays',
  'Strings',
  'Linked List',
  'Trees',
  'Graphs',
  'Dynamic Programming',
  'Binary Search',
  'Recursion',
  'Stack/Queue',
  'Greedy',
  'Bit Manipulation',
  'Heap',
  'Trie',
  'Math',
  'Other',
];
export const DSA_DIFFICULTIES = ['Easy', 'Medium', 'Hard'];
export const DSA_STATUSES = ['Todo', 'Attempted', 'Revisit', 'Solved'];
export const DSA_SHEET_TAGS = ['Striver', 'Blind 75', 'Love Babbar', 'NeetCode 150', 'Custom'];

function DsaProblemModalContent({ mode, initialProblem, defaultTopic, onClose, onSave, onDelete }) {
  const [form, setForm] = useState(() =>
    mode === 'edit' && initialProblem
      ? {
          title: initialProblem.title || '',
          platform: initialProblem.platform || 'LeetCode',
          problemLink: initialProblem.problemLink || '',
          topic: initialProblem.topic || 'Arrays',
          difficulty: initialProblem.difficulty || 'Medium',
          status: initialProblem.status || 'Todo',
          sheetTag: initialProblem.sheetTag || 'Striver',
          notes: initialProblem.notes || '',
        }
      : {
          title: '',
          platform: 'LeetCode',
          problemLink: '',
          topic: defaultTopic || 'Arrays',
          difficulty: 'Medium',
          status: 'Todo',
          sheetTag: 'Striver',
          notes: '',
        },
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape' && !saving && !deleting) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [saving, deleting, onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanTitle = form.title.trim();
    if (!cleanTitle) {
      setError('Please enter the problem title.');
      return;
    }

    const cleanLink = form.problemLink.trim();
    if (cleanLink && !/^https?:\/\//i.test(cleanLink)) {
      setError('Problem link must start with http:// or https://');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        ...form,
        title: cleanTitle,
        problemLink: cleanLink,
        notes: form.notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save problem.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!initialProblem?._id || !onDelete) return;
    setDeleting(true);
    setError('');
    try {
      await onDelete(initialProblem._id);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not delete problem.');
      setDeleting(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dsa-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving && !deleting) onClose();
      }}
    >
      <div className="modal-panel" style={{ maxWidth: 560 }}>
        <div className="modal-header">
          <h3 id="dsa-modal-title">{mode === 'edit' ? 'Edit DSA problem' : 'Add DSA problem'}</h3>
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
              <label htmlFor="dsa-title" className="field-label">
                Problem title
              </label>
              <input
                id="dsa-title"
                type="text"
                autoFocus
                maxLength={180}
                placeholder="e.g., Longest Substring Without Repeating Characters"
                className="input"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              />
            </div>

            <div className="modal-row">
              <div className="field">
                <label htmlFor="dsa-topic" className="field-label">
                  Topic
                </label>
                <select
                  id="dsa-topic"
                  className="select"
                  value={form.topic}
                  onChange={(e) => setForm((p) => ({ ...p, topic: e.target.value }))}
                >
                  {DSA_TOPICS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="dsa-difficulty" className="field-label">
                  Difficulty
                </label>
                <select
                  id="dsa-difficulty"
                  className="select"
                  value={form.difficulty}
                  onChange={(e) => setForm((p) => ({ ...p, difficulty: e.target.value }))}
                >
                  {DSA_DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="modal-row">
              <div className="field">
                <label htmlFor="dsa-status" className="field-label">
                  Status
                </label>
                <select
                  id="dsa-status"
                  className="select"
                  value={form.status}
                  onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                >
                  {DSA_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="dsa-platform" className="field-label">
                  Platform
                </label>
                <select
                  id="dsa-platform"
                  className="select"
                  value={form.platform}
                  onChange={(e) => setForm((p) => ({ ...p, platform: e.target.value }))}
                >
                  {DSA_PLATFORMS.map((pl) => (
                    <option key={pl} value={pl}>
                      {pl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="modal-row">
              <div className="field">
                <label htmlFor="dsa-sheet" className="field-label">
                  Sheet tag
                </label>
                <select
                  id="dsa-sheet"
                  className="select"
                  value={form.sheetTag}
                  onChange={(e) => setForm((p) => ({ ...p, sheetTag: e.target.value }))}
                >
                  {DSA_SHEET_TAGS.map((tag) => (
                    <option key={tag} value={tag}>
                      {tag}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="dsa-link" className="field-label">
                  Problem link
                  <span className="field-hint">Optional</span>
                </label>
                <input
                  id="dsa-link"
                  type="url"
                  placeholder="https://leetcode.com/problems/..."
                  className="input"
                  value={form.problemLink}
                  onChange={(e) => setForm((p) => ({ ...p, problemLink: e.target.value }))}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="dsa-notes" className="field-label">
                Approach / Notes
                <span className="field-hint">Time &amp; space complexity, edge cases</span>
              </label>
              <textarea
                id="dsa-notes"
                maxLength={3000}
                placeholder="Sliding window + HashMap for O(n) time, O(min(n, m)) space…"
                className="textarea"
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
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
                  'Add problem'
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function DsaProblemModal(props) {
  if (!props.isOpen) return null;
  const resetKey = `${props.mode || 'create'}-${props.initialProblem?._id || props.defaultTopic || 'Arrays'}`;
  return <DsaProblemModalContent key={resetKey} {...props} />;
}
