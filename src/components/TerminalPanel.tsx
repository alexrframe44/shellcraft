import { FitAddon } from '@xterm/addon-fit';
import { Terminal } from '@xterm/xterm';
import '@xterm/xterm/css/xterm.css';
import { Terminal as TerminalIcon, Trash2 } from 'lucide-react';
import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import type { ShellAdapter } from '../adapters/ShellAdapter';
import type { ExecutionResult, ShellKind } from '../types/shell';

export interface TerminalPanelHandle {
  writeCommandOutput: (result: ExecutionResult) => void;
  writeBanner: (message: string) => void;
  clear: () => void;
}

interface TerminalPanelProps {
  adapter: ShellAdapter;
  shell: ShellKind;
  lastResult: ExecutionResult | null;
  onUserCommand?: (command: string) => void;
}

function getPrompt(shell: ShellKind, cwd: string): string {
  if (shell === 'powershell') {
    return `\x1b[33mPS ${cwd}>\x1b[0m `;
  }
  return `\x1b[36malex@windows\x1b[0m:\x1b[32m${cwd}\x1b[0m$ `;
}

export const TerminalPanel = forwardRef<TerminalPanelHandle, TerminalPanelProps>(
  function TerminalPanel({ adapter, shell, lastResult, onUserCommand }, ref) {
    const hostRef = useRef<HTMLDivElement | null>(null);
    const termRef = useRef<Terminal | null>(null);
    const fitRef = useRef<FitAddon | null>(null);
    const shellRef = useRef<ShellKind>(shell);
    const typedBuffer = useRef<string>('');

    useEffect(() => {
      shellRef.current = shell;
    }, [shell]);

    useEffect(() => {
      const container = hostRef.current;
      if (!container) return;

      const term = new Terminal({
        fontFamily: "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace",
        fontSize: 12.5,
        lineHeight: 1.4,
        cursorBlink: true,
        convertEol: true,
        theme: {
          background: '#0c0e11',
          foreground: '#e5e7eb',
          cursor: '#f59e0b',
          selectionBackground: 'rgba(245, 158, 11, 0.25)',
          black: '#1f2937',
          red: '#f87171',
          green: '#34d399',
          yellow: '#fbbf24',
          blue: '#60a5fa',
          magenta: '#f472b6',
          cyan: '#2dd4bf',
          white: '#eceef2',
        },
      });

      const fit = new FitAddon();
      term.loadAddon(fit);
      term.open(container);

      try {
        fit.fit();
      } catch {
        // Container may initially be hidden on mobile tab layout
      }

      termRef.current = term;
      fitRef.current = fit;

      term.writeln('\x1b[90mShellCraft ready. Click "Run" or type commands directly below.\x1b[0m');
      term.writeln('\x1b[90mTip: type "help" to see supported sandbox commands.\x1b[0m');
      term.write(getPrompt(shellRef.current, adapter.getCwd(shellRef.current)));

      const unsubscribePty = adapter.onPtyData((chunk) => {
        term.write(chunk);
      });

      const dataDisp = term.onData((data) => {
        if (data === '\r' || data === '\n') {
          const submitted = typedBuffer.current.trim();
          typedBuffer.current = '';
          if (submitted && onUserCommand) {
            onUserCommand(submitted);
          }
        } else if (data === '\x7f' || data === '\b') {
          typedBuffer.current = typedBuffer.current.slice(0, -1);
        } else if (data >= ' ') {
          typedBuffer.current += data;
        }
        void adapter.writePty(data, shellRef.current);
      });

      const observer = new ResizeObserver(() => {
        try {
          fit.fit();
          void adapter.resizePty(term.cols, term.rows);
        } catch {
          // Safe resize guard
        }
      });
      observer.observe(container);

      return () => {
        observer.disconnect();
        dataDisp.dispose();
        unsubscribePty();
        term.dispose();
      };
    }, [adapter, onUserCommand]);

    useImperativeHandle(ref, () => ({
      writeCommandOutput(result: ExecutionResult) {
        const term = termRef.current;
        if (!term) return;
        term.writeln('');
        term.write(getPrompt(result.shell, result.cwd));
        term.writeln(`\x1b[1m${result.command}\x1b[0m`);
        if (result.stdout) {
          term.writeln(result.stdout.replace(/\n/g, '\r\n'));
        }
        if (result.stderr) {
          term.writeln(`\x1b[31m${result.stderr.replace(/\n/g, '\r\n')}\x1b[0m`);
        }
        term.write(getPrompt(result.shell, result.cwd));
        term.scrollToBottom();
      },
      writeBanner(message: string) {
        const term = termRef.current;
        if (!term) return;
        term.writeln(`\r\n\x1b[33m${message}\x1b[0m`);
        term.write(getPrompt(shellRef.current, adapter.getCwd(shellRef.current)));
        term.scrollToBottom();
      },
      clear() {
        const term = termRef.current;
        if (!term) return;
        term.clear();
        term.write(getPrompt(shellRef.current, adapter.getCwd(shellRef.current)));
      },
    }));

    return (
      <section className="panel-section" aria-label="Live terminal output">
        <div className="panel-bar">
          <div className="panel-title">
            <TerminalIcon size={14} style={{ color: 'var(--accent-amber)' }} />
            <span>{shell === 'powershell' ? 'PowerShell Execution' : 'Bash (WSL2) Execution'}</span>
          </div>
          <div className="panel-meta">
            {lastResult && (
              <>
                <span className={`exit-pill ${lastResult.exitCode === 0 ? 'ok' : 'err'}`}>
                  exit {lastResult.exitCode}
                </span>
                <span>{lastResult.durationMs}ms</span>
              </>
            )}
            <button
              type="button"
              id="clear-terminal-btn"
              className="icon-btn"
              style={{ height: 26, minWidth: 26, padding: '0 6px' }}
              onClick={() => {
                termRef.current?.clear();
                termRef.current?.write(getPrompt(shellRef.current, adapter.getCwd(shellRef.current)));
              }}
              title="Clear terminal"
              aria-label="Clear terminal"
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>
        <div className="terminal-wrap" ref={hostRef} />
      </section>
    );
  },
);
