import { History, RotateCcw } from 'lucide-react';
import type { AdapterMeta, LearningMode, ShellKind } from '../types/shell';

interface HeaderProps {
  meta: AdapterMeta;
  shell: ShellKind;
  onShellChange: (shell: ShellKind) => void;
  mode: LearningMode;
  onModeChange: (mode: LearningMode) => void;
  historyCount: number;
  onOpenHistory: () => void;
  onResetSandbox?: () => void;
}

export function Header({
  meta,
  shell,
  onShellChange,
  mode,
  onModeChange,
  historyCount,
  onOpenHistory,
  onResetSandbox,
}: HeaderProps) {
  return (
    <header className="app-header">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">
          &gt;_
        </div>
        <h1 className="brand-title">ShellCraft</h1>
        <span className={`env-badge ${meta.kind === 'mock' ? 'is-mock' : 'is-tauri'}`} title={meta.description}>
          {meta.kind === 'mock' ? 'Sandbox · Simulated PC' : 'Live Desktop Shell'}
        </span>
      </div>

      <div className="header-controls">
        <div className="segmented" role="group" aria-label="Target shell">
          <button
            type="button"
            id="shell-powershell-btn"
            className={`segmented-btn ${shell === 'powershell' ? 'is-active ps' : ''}`}
            onClick={() => onShellChange('powershell')}
          >
            PS<span className="hide-xs"> / PowerShell</span>
          </button>
          <button
            type="button"
            id="shell-bash-btn"
            className={`segmented-btn ${shell === 'bash' ? 'is-active bash' : ''}`}
            onClick={() => onShellChange('bash')}
          >
            Bash<span className="hide-xs"> (WSL2)</span>
          </button>
        </div>

        <div className="segmented hide-xs" role="group" aria-label="Learning mode">
          <button
            type="button"
            id="mode-guided-btn"
            className={`segmented-btn ${mode === 'guided' ? 'is-active' : ''}`}
            onClick={() => onModeChange('guided')}
          >
            Guided
          </button>
          <button
            type="button"
            id="mode-fill-btn"
            className={`segmented-btn ${mode === 'fill-in' ? 'is-active' : ''}`}
            onClick={() => onModeChange('fill-in')}
          >
            Fill-in
          </button>
          <button
            type="button"
            id="mode-free-btn"
            className={`segmented-btn ${mode === 'free' ? 'is-active' : ''}`}
            onClick={() => onModeChange('free')}
          >
            Terminal
          </button>
        </div>

        {meta.kind === 'mock' && onResetSandbox && (
          <button
            type="button"
            id="reset-sandbox-btn"
            className="icon-btn"
            onClick={onResetSandbox}
            title="Reset simulated Windows files"
            aria-label="Reset simulated Windows files"
          >
            <RotateCcw size={15} />
          </button>
        )}

        <button
          type="button"
          id="open-history-btn"
          className="icon-btn"
          onClick={onOpenHistory}
          title="Command history"
          aria-label="Open command history"
        >
          <History size={15} />
          {historyCount > 0 && <span>{historyCount}</span>}
        </button>
      </div>
    </header>
  );
}
