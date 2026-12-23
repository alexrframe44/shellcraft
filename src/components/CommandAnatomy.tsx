import { Check, Code2, Copy } from 'lucide-react';
import { useState } from 'react';
import { analyzeCommand } from '../engine/tokenizer';
import type { AnatomyToken, ShellKind, TokenRole } from '../types/shell';

interface CommandAnatomyProps {
  command: string;
  shell: ShellKind;
}

const ROLE_LABELS: Record<TokenRole, string> = {
  program: 'Command',
  subcommand: 'Subcommand',
  flag: 'Flag / Option',
  value: 'Value',
  path: 'Path',
  pipe: 'Pipe',
  operator: 'Operator',
  variable: 'Variable / Block',
  string: 'Quoted Text',
  comment: 'Comment',
};

export function CommandAnatomy({ command, shell }: CommandAnatomyProps) {
  const tokens = analyzeCommand(command, shell);
  const key = `${shell}::${command}`;
  const [selection, setSelection] = useState<{ key: string; index: number }>({ key, index: 0 });
  const [copied, setCopied] = useState(false);

  const selectedIndex = selection.key === key ? selection.index : 0;
  const active: AnatomyToken | undefined = tokens[selectedIndex] ?? tokens[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <section className="panel-section" aria-label="Command anatomy inspector">
      <div className="panel-bar">
        <div className="panel-title">
          <Code2 size={14} style={{ color: 'var(--accent-teal)' }} />
          <span>Command Anatomy</span>
        </div>
        <div className="panel-meta">
          <span>{tokens.length} tokens</span>
          <button
            type="button"
            id="copy-command-btn"
            className="icon-btn"
            style={{ height: 26, minWidth: 26, padding: '0 6px' }}
            onClick={handleCopy}
            title="Copy command"
            aria-label="Copy command"
          >
            {copied ? <Check size={13} style={{ color: 'var(--risk-safe)' }} /> : <Copy size={13} />}
          </button>
        </div>
      </div>

      <div className="anatomy-body">
        <div className="token-stream" role="list" aria-label="Interactive command tokens">
          {tokens.length === 0 ? (
            <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
              Build or type a command to inspect each part.
            </span>
          ) : (
            tokens.map((tok, idx) => (
              <button
                key={`${tok.text}-${idx}`}
                type="button"
                role="listitem"
                className={`token-chip tok-${tok.role} ${idx === selectedIndex ? 'is-selected' : ''}`}
                onClick={() => setSelection({ key, index: idx })}
              >
                {tok.text}
              </button>
            ))
          )}
        </div>

        {active && (
          <div className="token-inspector" aria-live="polite">
            <div className={`inspector-role tok-${active.role}`}>{ROLE_LABELS[active.role]}</div>
            <h3 className="inspector-title">
              <code style={{ fontFamily: 'var(--font-mono)', marginRight: 8 }}>{active.text}</code>
              · {active.summary}
            </h3>
            <p className="inspector-detail">{active.detail}</p>
            {active.equivalent && (
              <div className="inspector-equiv">
                {shell === 'powershell' && active.equivalent.bash && (
                  <span>Bash equivalent: {active.equivalent.bash}</span>
                )}
                {shell === 'bash' && active.equivalent.powershell && (
                  <span>PowerShell equivalent: {active.equivalent.powershell}</span>
                )}
              </div>
            )}
          </div>
        )}

        <div className="anatomy-legend" aria-hidden="true">
          <span className="tok-program">● Command</span>
          <span className="tok-flag">● Flag</span>
          <span className="tok-path">● Path</span>
          <span className="tok-pipe">● Pipe</span>
          <span className="tok-variable">● Variable</span>
        </div>
      </div>
    </section>
  );
}
