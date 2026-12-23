import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import type {
  AdapterMeta,
  DryRunResult,
  ExecutionResult,
  FileNode,
  ShellKind,
  TaskDefinition,
  UnsubscribeFn,
} from '../types/shell';
import type { ShellAdapter } from './ShellAdapter';

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

/**
 * Production desktop adapter invoking Rust commands inside src-tauri/.
 * Uses portable-pty for real interactive PowerShell (pwsh / powershell.exe)
 * and WSL2 Bash sessions on Windows.
 */
export class TauriShellAdapter implements ShellAdapter {
  private cwdMap: Record<ShellKind, string> = {
    powershell: 'C:\\Users',
    bash: '/home',
  };

  getMeta(): AdapterMeta {
    return {
      kind: 'tauri',
      label: 'Local Windows Shell',
      description: 'Connected directly to your computer via Tauri + portable-pty.',
      availableShells: ['powershell', 'bash'],
      osLabel: 'Desktop Native',
    };
  }

  getCwd(shell: ShellKind): string {
    return this.cwdMap[shell];
  }

  async listDir(path: string): Promise<FileNode[]> {
    return invoke<FileNode[]>('list_dir', { path });
  }

  async execute(command: string, shell: ShellKind): Promise<ExecutionResult> {
    const result = await invoke<ExecutionResult>('execute_command', { command, shell });
    if (result.cwd) {
      this.cwdMap[shell] = result.cwd;
    }
    return result;
  }

  async preview(
    task: TaskDefinition,
    shell: ShellKind,
    values: Record<string, string | boolean | number>,
  ): Promise<DryRunResult> {
    const previewCmd = task.buildDryRunCommand
      ? task.buildDryRunCommand(shell, values)
      : task.buildCommand(shell, values);

    const result = await this.execute(previewCmd, shell);
    return {
      command: previewCmd,
      summary: 'Live dry-run output returned directly from your local shell.',
      changes: [{ action: 'inspect', source: previewCmd }],
      output: result.stdout || result.stderr || '(no output)',
    };
  }

  async writePty(data: string, shell: ShellKind): Promise<void> {
    await invoke('pty_write', { data, shell });
  }

  async resizePty(cols: number, rows: number): Promise<void> {
    await invoke('pty_resize', { cols, rows });
  }

  onPtyData(cb: (chunk: string) => void): UnsubscribeFn {
    let unlisten: (() => void) | undefined;
    listen<string>('pty-data', (event) => {
      cb(event.payload);
    }).then((fn) => {
      unlisten = fn;
    });
    return () => {
      if (unlisten) unlisten();
    };
  }

  async resetEnvironment(): Promise<void> {
    // Intentionally does NOT wipe real device files.
  }
}
