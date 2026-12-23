import type { ShellKind, TaskDefinition } from '../types/shell';

/**
 * Safely quotes an argument for the target shell so paths with spaces,
 * special characters, or user input cannot unexpectedly break command syntax.
 */
export function quoteArg(value: string, shell: ShellKind): string {
  if (value.length === 0) {
    return shell === 'powershell' ? "''" : "''";
  }

  // Simple safe tokens do not need quotes
  if (/^[a-zA-Z0-9._:/\\-]+$/.test(value)) {
    return value;
  }

  if (shell === 'powershell') {
    // PowerShell single-quoted strings are literal; double single quotes to escape them
    return `'${value.replace(/'/g, "''")}'`;
  }

  // POSIX / Bash single-quoted strings escape single quotes via '\''
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

/**
 * Converts a Windows path (e.g. C:\Users\Alex\Pictures) to a WSL2 / Bash path
 * (/mnt/c/Users/Alex/Pictures) when displaying equivalent Bash commands.
 */
export function toBashPath(winPath: string): string {
  const normalized = winPath.replace(/\\/g, '/');
  const driveMatch = normalized.match(/^([a-zA-Z]):(\/.*)?$/);
  if (driveMatch) {
    const drive = driveMatch[1].toLowerCase();
    const rest = driveMatch[2] ?? '';
    return `/mnt/${drive}${rest}`;
  }
  return normalized;
}

/**
 * Normalizes a path to match the active shell convention.
 */
export function formatPathForShell(path: string, shell: ShellKind): string {
  if (shell === 'bash') {
    return toBashPath(path);
  }
  // Keep Windows backslashes for PowerShell
  if (/^\/mnt\/([a-zA-Z])(\/.*)?$/.test(path)) {
    const match = path.match(/^\/mnt\/([a-zA-Z])(\/.*)?$/);
    if (match) {
      return `${match[1].toUpperCase()}:${(match[2] ?? '\\').replace(/\//g, '\\')}`;
    }
  }
  return path.replace(/\//g, '\\');
}

export function getDefaultParamValues(
  task: TaskDefinition,
): Record<string, string | boolean | number> {
  const values: Record<string, string | boolean | number> = {};
  for (const param of task.parameters) {
    values[param.id] = param.defaultValue;
  }
  return values;
}

/**
 * Replaces the first exact occurrence of the task's challenge target token
 * with a visual blank placeholder for Fill-in-the-Blank learning mode.
 */
export function buildChallengeTemplate(
  command: string,
  task: TaskDefinition,
  shell: ShellKind,
): { before: string; target: string; after: string } | null {
  const target = task.challenge.blankTarget[shell];
  if (!target) return null;

  const idx = command.indexOf(target);
  if (idx === -1) return null;

  return {
    before: command.slice(0, idx),
    target,
    after: command.slice(idx + target.length),
  };
}
