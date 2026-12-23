import { Code2, Play, X } from 'lucide-react';
import type { HistoryEntry } from '../types/shell';

interface HistoryDrawerProps {
  open: boolean;
  entries: HistoryEntry[];
  onClose: () => void;
  onInspect: (entry: HistoryEntry) => void;
  onRerun: (entry: HistoryEntry) => void;
}

export function HistoryDrawer({ open, entries, onClose, onInspect, onRerun }: HistoryDrawerProps) {
  if (!open) return null;

  return (
    <div className="drawer-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Command history">
      <div className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <h2>Command History ({entries.length})</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close history">
            <X size={16} />
          </button>
        </div>
        <div className="drawer-body">
          {entries.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: 13, padding: 12 }}>
              Commands you preview or execute will appear here so you can review, inspect, or re-run them anytime.
            </p>
          ) : (
            entries.map((entry) => (
              <div className="history-card" key={entry.id}>
                <div className="history-actions">
                  <span>
                    {entry.taskTitle ?? 'Free Terminal'} · {entry.shell === 'powershell' ? 'PS' : 'Bash'}
                    {entry.isDryRun ? ' (Dry-Run)' : ''}
                  </span>
                  <span className={`exit-pill ${entry.exitCode === 0 ? 'ok' : 'err'}`}>
                    exit {entry.exitCode}
                  </span>
                </div>
                <div className="history-cmd">{entry.command}</div>
                <div className="history-actions">
                  <span>
                    {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })} · {entry.durationMs}ms
                  </span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ height: 26, fontSize: 11, padding: '0 8px' }}
                      onClick={() => {
                        onInspect(entry);
                        onClose();
                      }}
                    >
                      <Code2 size={12} /> Inspect
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ height: 26, fontSize: 11, padding: '0 8px' }}
                      onClick={() => {
                        onRerun(entry);
                        onClose();
                      }}
                    >
                      <Play size={12} /> Re-run
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
