import { Eye, Lightbulb, Play, Sparkles, Terminal } from 'lucide-react';
import { useState } from 'react';
import { buildChallengeTemplate } from '../engine/commandBuilder';
import type {
  DryRunResult,
  LearningMode,
  RiskAssessment,
  ShellKind,
  TaskDefinition,
} from '../types/shell';
import { RiskBanner } from './RiskBanner';

interface TaskBuilderProps {
  task: TaskDefinition;
  shell: ShellKind;
  mode: LearningMode;
  onModeChange: (mode: LearningMode) => void;
  values: Record<string, string | boolean | number>;
  onParamChange: (id: string, value: string | boolean | number) => void;
  command: string;
  risk: RiskAssessment;
  dryRun: DryRunResult | null;
  running: boolean;
  onPreview: () => void;
  onRun: () => void;
  onQuickPrompt: (cmd: string) => void;
}

const FREE_MODE_SUGGESTIONS: Record<ShellKind, string[]> = {
  powershell: [
    'Get-ChildItem',
    'Get-Service',
    'Get-PSDrive -Name C',
    'Get-NetTCPConnection -State Listen',
    'git status',
  ],
  bash: [
    'ls -la',
    'pwd',
    'df -h',
    'ss -tulpn',
    'git status',
  ],
};

export function TaskBuilder({
  task,
  shell,
  mode,
  onModeChange,
  values,
  onParamChange,
  command,
  risk,
  dryRun,
  running,
  onPreview,
  onRun,
  onQuickPrompt,
}: TaskBuilderProps) {
  const [blankInput, setBlankInput] = useState('');
  const [showHint, setShowHint] = useState(false);

  const challenge = buildChallengeTemplate(command, task, shell);
  const isBlankCorrect =
    challenge !== null &&
    blankInput.trim().toLowerCase() === challenge.target.toLowerCase();

  const canRun = mode !== 'fill-in' || !challenge || isBlankCorrect;

  return (
    <main className="builder-pane" aria-label="Task builder">
      <div className="task-header">
        <div className="task-kicker">
          <span>{task.domain.toUpperCase()}</span>
          <span>·</span>
          <span>{task.difficulty}</span>
        </div>
        <h2 className="task-title">{task.title}</h2>
        <p className="task-summary">{task.shortDescription}</p>
        <div className="goal-callout">
          <Lightbulb size={15} />
          <span>
            <strong>Why learn this:</strong> {task.learningGoal}
          </span>
        </div>
      </div>

      {/* Mode selector visible on small mobile screens */}
      <div className="segmented" style={{ marginBottom: 14, width: '100%', justifyContent: 'space-between' }}>
        <button
          type="button"
          className={`segmented-btn ${mode === 'guided' ? 'is-active' : ''}`}
          style={{ flex: 1 }}
          onClick={() => onModeChange('guided')}
        >
          Guided
        </button>
        <button
          type="button"
          className={`segmented-btn ${mode === 'fill-in' ? 'is-active' : ''}`}
          style={{ flex: 1 }}
          onClick={() => {
            setBlankInput('');
            setShowHint(false);
            onModeChange('fill-in');
          }}
        >
          Fill-in
        </button>
        <button
          type="button"
          className={`segmented-btn ${mode === 'free' ? 'is-active' : ''}`}
          style={{ flex: 1 }}
          onClick={() => onModeChange('free')}
        >
          Free Shell
        </button>
      </div>

      {mode === 'free' ? (
        <section className="free-hints">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Terminal size={15} style={{ color: 'var(--accent-teal)' }} />
            Free Terminal Mode
          </h3>
          <p className="task-summary" style={{ marginBottom: 12 }}>
            Type directly in the terminal panel on the right (or on the Execute tab on mobile). Every command you run is automatically reverse-explained in the Command Anatomy inspector.
          </p>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>
            Tap a starter command to inspect &amp; run:
          </div>
          <div className="hint-chips">
            {FREE_MODE_SUGGESTIONS[shell].map((cmd) => (
              <button
                key={cmd}
                type="button"
                className="hint-chip"
                onClick={() => onQuickPrompt(cmd)}
              >
                {cmd}
              </button>
            ))}
          </div>
        </section>
      ) : (
        <>
          <div className="params-grid">
            {task.parameters.map((param) => {
              const current = values[param.id] ?? param.defaultValue;

              if (param.type === 'toggle') {
                const checked = Boolean(current);
                return (
                  <div
                    key={param.id}
                    role="switch"
                    aria-checked={checked}
                    tabIndex={0}
                    className="toggle-row"
                    onClick={() => onParamChange(param.id, !checked)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onParamChange(param.id, !checked);
                      }
                    }}
                  >
                    <div>
                      <div className="field-label">{param.label}</div>
                      <div className="field-help">{param.description}</div>
                    </div>
                    <span className={`switch ${checked ? 'is-on' : ''}`} />
                  </div>
                );
              }

              if (param.type === 'select' && param.options) {
                return (
                  <label className="field" key={param.id} htmlFor={`param-${param.id}`}>
                    <span className="field-label">{param.label}</span>
                    <select
                      id={`param-${param.id}`}
                      className="select-input"
                      value={String(current)}
                      onChange={(e) => onParamChange(param.id, e.target.value)}
                    >
                      {param.options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <span className="field-help">{param.description}</span>
                  </label>
                );
              }

              return (
                <label className="field" key={param.id} htmlFor={`param-${param.id}`}>
                  <span className="field-label">{param.label}</span>
                  <input
                    id={`param-${param.id}`}
                    className="text-input"
                    type={param.type === 'number' ? 'number' : 'text'}
                    min={param.min}
                    max={param.max}
                    value={String(current)}
                    placeholder={param.placeholder}
                    onChange={(e) =>
                      onParamChange(
                        param.id,
                        param.type === 'number' ? Number(e.target.value) : e.target.value,
                      )
                    }
                  />
                  <span className="field-help">{param.description}</span>
                </label>
              );
            })}
          </div>

          {mode === 'fill-in' && challenge && (
            <section className="challenge-box" aria-label="Fill in the blank challenge">
              <div className="challenge-title">
                <Sparkles size={14} />
                <span>Training Wheels Challenge</span>
              </div>
              <p className="task-summary">{task.challenge.prompt}</p>
              <div className="challenge-cmd">
                <span>{challenge.before}</span>
                <input
                  id="challenge-blank-input"
                  type="text"
                  className={`blank-input ${isBlankCorrect ? 'is-correct' : ''}`}
                  value={blankInput}
                  onChange={(e) => setBlankInput(e.target.value)}
                  placeholder="type here..."
                  aria-label="Fill in the missing command token"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                />
                <span>{challenge.after}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ height: 30, fontSize: 12, padding: '0 10px' }}
                  onClick={() => setShowHint((h) => !h)}
                >
                  {showHint ? 'Hide hint' : 'Show hint'}
                </button>
                {!isBlankCorrect && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ height: 30, fontSize: 12, padding: '0 10px' }}
                    onClick={() => setBlankInput(challenge.target)}
                  >
                    Reveal answer
                  </button>
                )}
              </div>
              {showHint && !isBlankCorrect && (
                <p className="challenge-feedback">Hint: {task.challenge.hint}</p>
              )}
              {isBlankCorrect && (
                <p className="challenge-feedback ok">
                  Spot on! {task.challenge.explanation}
                </p>
              )}
            </section>
          )}

          <div className="action-bar">
            {task.buildDryRunCommand && (
              <button
                type="button"
                id="dry-run-btn"
                className="btn btn-secondary"
                disabled={running}
                onClick={onPreview}
              >
                <Eye size={15} />
                Dry-Run Preview
              </button>
            )}
            <button
              type="button"
              id="run-command-btn"
              className={`btn ${risk.level === 'destructive' ? 'btn-danger' : 'btn-primary'}`}
              disabled={running || !canRun}
              onClick={onRun}
            >
              <Play size={15} />
              {running ? 'Running…' : `Run in ${shell === 'powershell' ? 'PowerShell' : 'Bash'}`}
            </button>
          </div>

          <RiskBanner risk={risk} dryRun={dryRun} />
        </>
      )}
    </main>
  );
}
