import { formatPathForShell, toBashPath } from '../engine/commandBuilder';
import type {
  AdapterMeta,
  DiffChange,
  DryRunResult,
  ExecutionResult,
  FileNode,
  ShellKind,
  TaskDefinition,
  UnsubscribeFn,
} from '../types/shell';
import type { ShellAdapter } from './ShellAdapter';

interface MockService {
  name: string;
  displayName: string;
  status: 'Running' | 'Stopped';
  pid: number;
}

interface MockState {
  files: FileNode[];
  gitInitialized: boolean;
  gitBranch: string;
  gitCommits: { hash: string; message: string }[];
  services: MockService[];
  scheduledTasks: { name: string; time: string; script: string }[];
  cwdWin: string;
}

function createInitialState(): MockState {
  return {
    cwdWin: 'C:\\Users\\Alex',
    gitInitialized: false,
    gitBranch: 'main',
    gitCommits: [],
    services: [
      { name: 'Spooler', displayName: 'Print Spooler', status: 'Running', pid: 2412 },
      { name: 'sshd', displayName: 'OpenSSH SSH Server', status: 'Running', pid: 4180 },
      { name: 'wuauserv', displayName: 'Windows Update', status: 'Stopped', pid: 0 },
    ],
    scheduledTasks: [],
    files: [
      { path: 'C:\\Users\\Alex\\Pictures\\Inbox\\IMG_2041.jpg', name: 'IMG_2041.jpg', type: 'file', sizeBytes: 4_218_880, modified: '2026-10-12' },
      { path: 'C:\\Users\\Alex\\Pictures\\Inbox\\IMG_2042.jpg', name: 'IMG_2042.jpg', type: 'file', sizeBytes: 3_840_120, modified: '2026-10-12' },
      { path: 'C:\\Users\\Alex\\Pictures\\Inbox\\vacation_clip.mp4', name: 'vacation_clip.mp4', type: 'file', sizeBytes: 84_500_000, modified: '2026-10-14' },
      { path: 'C:\\Users\\Alex\\Pictures\\Inbox\\screenshot_app.png', name: 'screenshot_app.png', type: 'file', sizeBytes: 620_400, modified: '2026-11-02' },
      { path: 'C:\\Users\\Alex\\Documents\\budget_2026.xlsx', name: 'budget_2026.xlsx', type: 'file', sizeBytes: 1_240_000, modified: '2026-12-01' },
      { path: 'C:\\Users\\Alex\\Documents\\notes.txt', name: 'notes.txt', type: 'file', sizeBytes: 18_200, modified: '2026-12-18' },
      { path: 'C:\\Users\\Alex\\Documents\\project_backup.zip', name: 'project_backup.zip', type: 'file', sizeBytes: 142_800_000, modified: '2026-12-10' },
      { path: 'C:\\Users\\Alex\\Scripts\\backup.ps1', name: 'backup.ps1', type: 'file', sizeBytes: 4_120, modified: '2026-12-05' },
      { path: 'C:\\Users\\Alex\\Downloads\\installer_demo.iso', name: 'installer_demo.iso', type: 'file', sizeBytes: 612_000_000, modified: '2026-11-28' },
    ],
  };
}

function formatBytes(bytes = 0): string {
  if (bytes >= 1_000_000_000) return `${(bytes / 1_000_000_000).toFixed(2)} GB`;
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  if (bytes >= 1_000) return `${(bytes / 1_000).toFixed(1)} KB`;
  return `${bytes} B`;
}

function normalizeWinPath(p: string): string {
  if (/^\/mnt\/([a-zA-Z])(\/.*)?$/.test(p)) {
    const m = p.match(/^\/mnt\/([a-zA-Z])(\/.*)?$/);
    if (m) {
      return `${m[1].toUpperCase()}:${(m[2] ?? '\\').replace(/\//g, '\\')}`.replace(/\\+$/, '');
    }
  }
  return p.replace(/\//g, '\\').replace(/\\+$/, '');
}

/**
 * Safe in-browser simulated Windows environment. Lets users on Android or any
 * browser test ShellCraft tasks, real dry-run diffs, state changes, and
 * interactive commands with zero risk.
 */
export class MockShellAdapter implements ShellAdapter {
  private state: MockState = createInitialState();
  private ptyListeners: Set<(chunk: string) => void> = new Set();
  private lineBuffer = '';

  getMeta(): AdapterMeta {
    return {
      kind: 'mock',
      label: 'Simulated Windows PC',
      description: 'Browser sandbox simulating C:\\Users\\Alex — ideal for testing on Android or before installing on Windows.',
      availableShells: ['powershell', 'bash'],
      osLabel: 'Windows 11 (Simulated)',
    };
  }

  getCwd(shell: ShellKind): string {
    return shell === 'bash' ? toBashPath(this.state.cwdWin) : this.state.cwdWin;
  }

  async listDir(path: string): Promise<FileNode[]> {
    const norm = normalizeWinPath(path).toLowerCase();
    return this.state.files.filter((f) => {
      const parent = f.path.slice(0, f.path.lastIndexOf('\\')).toLowerCase();
      return parent === norm || f.path.toLowerCase().startsWith(`${norm}\\`);
    });
  }

  private emitPty(chunk: string): void {
    for (const cb of this.ptyListeners) {
      cb(chunk);
    }
  }

  onPtyData(cb: (chunk: string) => void): UnsubscribeFn {
    this.ptyListeners.add(cb);
    return () => this.ptyListeners.delete(cb);
  }

  async resizePty(): Promise<void> {
    // No-op in browser mock
  }

  async resetEnvironment(): Promise<void> {
    this.state = createInitialState();
  }

  async preview(
    task: TaskDefinition,
    shell: ShellKind,
    values: Record<string, string | boolean | number>,
  ): Promise<DryRunResult> {
    const cmd = task.buildDryRunCommand
      ? task.buildDryRunCommand(shell, values)
      : task.buildCommand(shell, values);

    const changes: DiffChange[] = [];
    let output = '';

    if (task.id === 'files-organize-photos') {
      const src = normalizeWinPath(String(values.source));
      const dst = normalizeWinPath(String(values.destination));
      const ext = String(values.extension).toLowerCase();
      const matches = this.state.files.filter(
        (f) => f.path.toLowerCase().startsWith(`${src.toLowerCase()}\\`) && f.name.toLowerCase().endsWith(ext),
      );

      for (const file of matches) {
        changes.push({
          action: 'move',
          source: formatPathForShell(file.path, shell),
          target: formatPathForShell(`${dst}\\${file.name}`, shell),
          note: formatBytes(file.sizeBytes),
        });
      }

      output = matches.length
        ? matches
            .map((f) =>
              shell === 'powershell'
                ? `What if: Performing the operation "Move File" on target "Item: ${f.path} Destination: ${dst}\\${f.name}".`
                : `mv -n ${toBashPath(f.path)} ${toBashPath(dst)}/`,
            )
            .join('\n')
        : `No files matching *${ext} found in ${formatPathForShell(src, shell)}.`;

      return {
        command: cmd,
        summary: `Would move ${matches.length} ${ext} file${matches.length === 1 ? '' : 's'} without overwriting existing files.`,
        changes,
        output,
      };
    }

    if (task.id === 'files-batch-rename') {
      const folder = normalizeWinPath(String(values.folder));
      const pattern = String(values.pattern || '*').toLowerCase().replace('*', '');
      const prefix = String(values.prefix || '');
      const matches = this.state.files.filter(
        (f) =>
          f.path.toLowerCase().startsWith(`${folder.toLowerCase()}\\`) &&
          f.name.toLowerCase().includes(pattern),
      );

      for (const file of matches) {
        changes.push({
          action: 'rename',
          source: file.name,
          target: `${prefix}${file.name}`,
          note: formatBytes(file.sizeBytes),
        });
      }

      output = matches.length
        ? matches
            .map((f) =>
              shell === 'powershell'
                ? `What if: Performing the operation "Rename File" on target "Item: ${f.path} Destination: ${folder}\\${prefix}${f.name}".`
                : `rename prefix '${prefix}' ${toBashPath(f.path)} -> ${prefix}${f.name}`,
            )
            .join('\n')
        : `No files matched pattern ${values.pattern} in ${formatPathForShell(folder, shell)}.`;

      return {
        command: cmd,
        summary: `Would rename ${matches.length} file${matches.length === 1 ? '' : 's'} with prefix "${prefix}".`,
        changes,
        output,
      };
    }

    if (task.id === 'auto-backup-folder') {
      const src = normalizeWinPath(String(values.source));
      const dst = normalizeWinPath(String(values.destination));
      const matches = this.state.files.filter((f) =>
        f.path.toLowerCase().startsWith(`${src.toLowerCase()}\\`),
      );

      for (const file of matches) {
        const rel = file.path.slice(src.length + 1);
        changes.push({
          action: 'create',
          source: formatPathForShell(file.path, shell),
          target: formatPathForShell(`${dst}\\${rel}`, shell),
          note: formatBytes(file.sizeBytes),
        });
      }

      output = matches.length
        ? matches
            .map((f) =>
              shell === 'powershell'
                ? `What if: Performing the operation "Copy File" on target "Item: ${f.path} Destination: ${dst}\\${f.name}".`
                : `sending incremental file list\n${f.name} (${formatBytes(f.sizeBytes)})`,
            )
            .join('\n')
        : `No files found under ${formatPathForShell(src, shell)}.`;

      return {
        command: cmd,
        summary: `Would copy ${matches.length} file${matches.length === 1 ? '' : 's'} to backup destination (originals untouched).`,
        changes,
        output,
      };
    }

    if (task.id === 'auto-schedule-task') {
      const name = String(values.taskName || 'DailyDocsBackup');
      const time = String(values.time || '09:00');
      const script = formatPathForShell(String(values.script), shell);
      changes.push({
        action: 'schedule',
        source: name,
        target: `Daily at ${time}`,
        note: script,
      });
      return {
        command: cmd,
        summary: `Would register recurring job "${name}" running daily at ${time}.`,
        changes,
        output:
          shell === 'powershell'
            ? `What if: Performing the operation "Register-ScheduledTask" on target "${name}" (Daily at ${time}).`
            : `PREVIEW cron schedule (${time} daily): ${script}`,
      };
    }

    if (task.id === 'server-service-check') {
      const name = String(values.serviceName || 'Spooler');
      const svc = this.state.services.find((s) => s.name === name);
      changes.push({
        action: values.restart ? 'modify' : 'inspect',
        source: name,
        target: values.restart ? 'Restart -> Running' : svc?.status ?? 'Unknown',
        note: svc?.displayName,
      });
      return {
        command: cmd,
        summary: values.restart
          ? `Would restart background service "${name}" (${svc?.displayName ?? 'Service'}).`
          : `Read-only check of service "${name}" (${svc?.status ?? 'Unknown'}).`,
        changes,
        output:
          shell === 'powershell'
            ? `What if: Performing the operation "Restart-Service" on target "${svc?.displayName ?? name} (${name})".`
            : `● ${name}.service - ${svc?.displayName ?? name}\n   Active: ${svc?.status === 'Running' ? 'active (running)' : 'inactive (dead)'}`,
      };
    }

    return {
      command: cmd,
      summary: 'Read-only preview — no files or settings will be changed.',
      changes: [{ action: 'inspect', source: cmd }],
      output: `Preview ready for: ${cmd}`,
    };
  }

  async writePty(data: string, shell: ShellKind): Promise<void> {
    for (const ch of data) {
      if (ch === '\r' || ch === '\n') {
        const cmd = this.lineBuffer.trim();
        this.lineBuffer = '';
        this.emitPty('\r\n');
        if (cmd.length > 0) {
          if (cmd === 'clear' || cmd === 'cls') {
            this.emitPty('\x1b[2J\x1b[H');
          } else {
            const res = await this.execute(cmd, shell);
            if (res.stdout) this.emitPty(res.stdout.replace(/\n/g, '\r\n') + '\r\n');
            if (res.stderr) this.emitPty(`\x1b[31m${res.stderr.replace(/\n/g, '\r\n')}\x1b[0m\r\n`);
          }
        }
        const prompt =
          shell === 'powershell'
            ? `\x1b[33mPS ${this.getCwd(shell)}>\x1b[0m `
            : `\x1b[36malex@windows\x1b[0m:\x1b[32m${this.getCwd(shell)}\x1b[0m$ `;
        this.emitPty(prompt);
      } else if (ch === '\x7f' || ch === '\b') {
        if (this.lineBuffer.length > 0) {
          this.lineBuffer = this.lineBuffer.slice(0, -1);
          this.emitPty('\b \b');
        }
      } else if (ch === '\x03') {
        this.lineBuffer = '';
        this.emitPty('^C\r\n');
        const prompt =
          shell === 'powershell'
            ? `\x1b[33mPS ${this.getCwd(shell)}>\x1b[0m `
            : `\x1b[36malex@windows\x1b[0m:\x1b[32m${this.getCwd(shell)}\x1b[0m$ `;
        this.emitPty(prompt);
      } else if (ch >= ' ') {
        this.lineBuffer += ch;
        this.emitPty(ch);
      }
    }
  }

  async execute(command: string, shell: ShellKind): Promise<ExecutionResult> {
    const start = performance.now();
    const cmd = command.trim();
    let stdout = '';
    let stderr = '';
    let exitCode = 0;

    // Small realistic delay so users see execution timing cleanly
    await new Promise((r) => setTimeout(r, 90));

    // Dry-run flags
    if (/-WhatIf\b/i.test(cmd) || /--dry-run\b/i.test(cmd)) {
      stdout = `[Dry-Run] Simulated safely — zero changes written.\nCommand: ${cmd}`;
    } else if (/^pwd$/i.test(cmd) || /^Get-Location$/i.test(cmd)) {
      stdout = this.getCwd(shell);
    } else if (/^(ls|dir|Get-ChildItem)(\s|$)/i.test(cmd) && !/Move-Item|Rename-Item|Sort-Object|Export-Csv/i.test(cmd)) {
      const files = this.state.files.slice(0, 12);
      stdout = files
        .map((f) => `${(f.modified ?? '2026-12-01').padEnd(12)} ${formatBytes(f.sizeBytes).padStart(9)}  ${formatPathForShell(f.path, shell)}`)
        .join('\n');
    } else if (/Move-Item|(-exec\s+mv\s+-n)/i.test(cmd)) {
      const extMatch = cmd.match(/\*\.(jpg|png|mp4|txt)/i);
      const ext = extMatch ? `.${extMatch[1].toLowerCase()}` : '.jpg';
      const dstMatch = cmd.match(/-Destination\s+'([^']+)'|-Destination\s+(\S+)|mv\s+-n\s+\{\}\s+'([^']+)'|mv\s+-n\s+\{\}\s+(\S+)/i);
      const dst = normalizeWinPath(dstMatch?.[1] ?? dstMatch?.[2] ?? dstMatch?.[3] ?? dstMatch?.[4] ?? 'C:\\Users\\Alex\\Pictures\\Sorted');

      let moved = 0;
      this.state.files = this.state.files.map((f) => {
        if (f.path.includes('Pictures\\Inbox') && f.name.toLowerCase().endsWith(ext)) {
          moved++;
          return { ...f, path: `${dst}\\${f.name}` };
        }
        return f;
      });
      stdout = moved
        ? `Moved ${moved} *${ext} file(s) -> ${formatPathForShell(dst, shell)}`
        : `0 files matched *${ext} in Pictures\\Inbox (try resetting the sandbox to run again).`;
    } else if (/Rename-Item|rename prefix/i.test(cmd)) {
      const prefixMatch = cmd.match(/\{\s*'([^']+)'\s*\+/) ?? cmd.match(/\/([a-zA-Z0-9_-]+)'?\s*\\;/);
      const prefix = prefixMatch?.[1] ?? '2026_trip_';
      let count = 0;
      this.state.files = this.state.files.map((f) => {
        if (f.path.includes('Pictures\\Inbox') && f.name.toLowerCase().endsWith('.jpg') && !f.name.startsWith(prefix)) {
          count++;
          const nextName = `${prefix}${f.name}`;
          const dir = f.path.slice(0, f.path.lastIndexOf('\\'));
          return { ...f, name: nextName, path: `${dir}\\${nextName}` };
        }
        return f;
      });
      stdout = count
        ? `Renamed ${count} file(s) with prefix "${prefix}".`
        : `No unprefixed .jpg files left in Pictures\\Inbox.`;
    } else if (/Sort-Object.*-Descending|du\s+-h/i.test(cmd)) {
      const limitMatch = cmd.match(/-First\s+(\d+)|-n\s+(\d+)/i);
      const limit = Number(limitMatch?.[1] ?? limitMatch?.[2] ?? 5);
      const top = [...this.state.files].sort((a, b) => (b.sizeBytes ?? 0) - (a.sizeBytes ?? 0)).slice(0, limit);
      stdout = [
        'Name                        Size',
        '--------------------------  ---------',
        ...top.map((f) => `${f.name.padEnd(26)}  ${formatBytes(f.sizeBytes).padStart(9)}`),
      ].join('\n');
    } else if (/git\s+init/i.test(cmd)) {
      this.state.gitInitialized = true;
      const msgMatch = cmd.match(/-m\s+'([^']+)'|-m\s+"([^"]+)"|-m\s+(\S+)/);
      const msg = msgMatch?.[1] ?? msgMatch?.[2] ?? msgMatch?.[3];
      if (msg) {
        const hash = Math.random().toString(16).slice(2, 9);
        this.state.gitCommits.unshift({ hash, message: msg });
        stdout = `Initialized empty Git repository in ${formatPathForShell(this.state.cwdWin + '\\.git', shell)}\n[${this.state.gitBranch} (root-commit) ${hash}] ${msg}\n 9 files changed, 184 insertions(+)`;
      } else {
        stdout = `Initialized empty Git repository in ${formatPathForShell(this.state.cwdWin + '\\.git', shell)}`;
      }
    } else if (/git\s+status/i.test(cmd)) {
      if (!this.state.gitInitialized) {
        stderr = 'fatal: not a git repository (run "Initialize Repo & First Commit" first).';
        exitCode = 128;
      } else {
        const logLines = this.state.gitCommits
          .slice(0, 5)
          .map((c, idx) => `* ${c.hash} ${idx === 0 ? `(HEAD -> ${this.state.gitBranch}) ` : ''}${c.message}`);
        stdout = [
          `## ${this.state.gitBranch}`,
          this.state.gitCommits.length ? logLines.join('\n') : '(no commits yet)',
        ].join('\n');
      }
    } else if (/git\s+switch\s+-c\s+/i.test(cmd)) {
      const m = cmd.match(/git\s+switch\s+-c\s+'?([^'\s]+)'?/i);
      const branch = m?.[1] ?? 'feature/new';
      this.state.gitInitialized = true;
      this.state.gitBranch = branch;
      stdout = `Switched to a new branch '${branch}'`;
    } else if (/Copy-Item|rsync/i.test(cmd)) {
      const dstMatch = cmd.match(/-Destination\s+'([^']+)'|-Destination\s+(\S+)|(\/mnt\/\S+)\s*$/i);
      const dst = normalizeWinPath(dstMatch?.[1] ?? dstMatch?.[2] ?? dstMatch?.[3] ?? 'C:\\Users\\Alex\\Backups\\Docs_2026');
      const docs = this.state.files.filter((f) => f.path.includes('\\Documents\\'));
      for (const d of docs) {
        const target = `${dst}\\${d.name}`;
        if (!this.state.files.some((existing) => existing.path === target)) {
          this.state.files.push({ ...d, path: target });
        }
      }
      stdout = `Copied ${docs.length} file(s) safely to ${formatPathForShell(dst, shell)}. Originals untouched.`;
    } else if (/Register-ScheduledTask|crontab/i.test(cmd)) {
      const nameMatch = cmd.match(/-TaskName\s+'?([^'\s]+)'?|\/tmp\/([^\s.]+)\.cron/i);
      const name = nameMatch?.[1] ?? nameMatch?.[2] ?? 'DailyDocsBackup';
      const timeMatch = cmd.match(/-At\s+'?(\d{2}:\d{2})'?/);
      const time = timeMatch?.[1] ?? '09:00';
      this.state.scheduledTasks.push({ name, time, script: 'backup.ps1' });
      stdout = `Registered task "${name}" (State: Ready, Trigger: Daily at ${time}).`;
    } else if (/Export-Csv|ls\s+-lh.*>/i.test(cmd)) {
      const outMatch = cmd.match(/-Path\s+'([^']+)'|-Path\s+(\S+)|>\s+'([^']+)'|>\s+(\S+)/i);
      const out = normalizeWinPath(outMatch?.[1] ?? outMatch?.[2] ?? outMatch?.[3] ?? outMatch?.[4] ?? 'C:\\Users\\Alex\\Documents\\inventory.csv');
      const docs = this.state.files.filter((f) => f.path.includes('\\Documents\\'));
      if (!this.state.files.some((f) => f.path === out)) {
        this.state.files.push({
          path: out,
          name: out.slice(out.lastIndexOf('\\') + 1),
          type: 'file',
          sizeBytes: docs.length * 92 + 40,
          modified: '2026-12-22',
        });
      }
      stdout = `Exported ${docs.length} rows to ${formatPathForShell(out, shell)}.`;
    } else if (/Get-NetTCPConnection|ss\s+-tu/i.test(cmd)) {
      stdout =
        shell === 'powershell'
          ? [
              'LocalAddress  LocalPort  OwningProcess  State',
              '------------  ---------  -------------  ------',
              '0.0.0.0       22         4180           Listen',
              '127.0.0.1     3000       9204           Listen',
              '127.0.0.1     5173       11840          Listen',
              '127.0.0.1     5432       3120           Listen',
            ].join('\n')
          : [
              'Netid  State   Local Address:Port  Process',
              'tcp    LISTEN  0.0.0.0:22          users:(("sshd",pid=4180))',
              'tcp    LISTEN  127.0.0.1:3000      users:(("node",pid=9204))',
              'tcp    LISTEN  127.0.0.1:5173      users:(("vite",pid=11840))',
              'tcp    LISTEN  127.0.0.1:5432      users:(("postgres",pid=3120))',
            ].join('\n');
    } else if (/Restart-Service|systemctl\s+restart/i.test(cmd)) {
      const m = cmd.match(/-Name\s+(\S+)|restart\s+(\S+)/i);
      const name = m?.[1] ?? m?.[2] ?? 'Spooler';
      const svc = this.state.services.find((s) => s.name.toLowerCase() === name.toLowerCase());
      if (svc) {
        svc.status = 'Running';
        svc.pid = svc.pid || 5890;
        stdout = `Restarted ${svc.name} (${svc.displayName}) — now Running (PID ${svc.pid}).`;
      } else {
        stderr = `Service '${name}' not found.`;
        exitCode = 1;
      }
    } else if (/Get-Service|systemctl\s+status/i.test(cmd)) {
      const m = cmd.match(/-Name\s+(\S+)|status\s+(\S+)/i);
      const name = m?.[1] ?? m?.[2];
      const matches = name
        ? this.state.services.filter((s) => s.name.toLowerCase() === name.toLowerCase())
        : this.state.services;
      stdout = matches
        .map((s) =>
          shell === 'powershell'
            ? `${s.status.padEnd(10)} ${s.name.padEnd(12)} ${s.displayName}`
            : `● ${s.name}.service - ${s.displayName}\n   Active: ${s.status === 'Running' ? 'active (running)' : 'inactive (dead)'}`,
        )
        .join('\n');
    } else if (/Get-PSDrive|df\s+-h/i.test(cmd)) {
      stdout =
        shell === 'powershell'
          ? [
              'Name   Used (GB)   Free (GB)   Provider    Root',
              '----   ---------   ---------   --------    ----',
              'C         184.20      292.74   FileSystem  C:\\',
              'D          62.10      437.90   FileSystem  D:\\',
            ].join('\n')
          : [
              'Filesystem      Size  Used Avail Use% Mounted on',
              'C:\\             477G  185G  293G  39% /mnt/c',
              'D:\\             500G   63G  438G  13% /mnt/d',
            ].join('\n');
    } else if (/^echo\s+/i.test(cmd)) {
      stdout = cmd.replace(/^echo\s+/i, '').replace(/^['"]|['"]$/g, '');
    } else if (/^help$/i.test(cmd)) {
      stdout = 'Simulated commands: ls/dir, pwd, git status, Get-Service, Get-PSDrive, Get-NetTCPConnection, echo, clear — or use any guided task!';
    } else {
      stdout = `[Simulated ${shell}] Executed: ${cmd}`;
    }

    const durationMs = Math.max(12, Math.round(performance.now() - start));
    return {
      command: cmd,
      shell,
      exitCode,
      stdout,
      stderr,
      durationMs,
      cwd: this.getCwd(shell),
      timestamp: Date.now(),
    };
  }
}
