import type {
  AdapterMeta,
  DryRunResult,
  ExecutionResult,
  FileNode,
  ShellKind,
  TaskDefinition,
  UnsubscribeFn,
} from '../types/shell';

/**
 * Decoupled execution interface implemented by:
 * - MockShellAdapter: safe simulated Windows filesystem in the browser (Android/web preview & unit tests)
 * - TauriShellAdapter: real local PowerShell (pwsh/powershell.exe) & WSL2 Bash via Rust portable-pty
 */
export interface ShellAdapter {
  getMeta(): AdapterMeta;
  getCwd(shell: ShellKind): string;
  listDir(path: string): Promise<FileNode[]>;
  execute(command: string, shell: ShellKind, task?: TaskDefinition): Promise<ExecutionResult>;
  preview(
    task: TaskDefinition,
    shell: ShellKind,
    values: Record<string, string | boolean | number>,
  ): Promise<DryRunResult>;
  /** Interactive PTY hooks (used by xterm.js Free Terminal mode) */
  writePty(data: string, shell: ShellKind): Promise<void>;
  resizePty(cols: number, rows: number): Promise<void>;
  onPtyData(cb: (chunk: string) => void): UnsubscribeFn;
  /** Resets the simulated environment (no-op warning on real devices) */
  resetEnvironment(): Promise<void>;
}
