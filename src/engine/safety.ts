import type { RiskAssessment, RiskLevel } from '../types/shell';

interface RiskRule {
  pattern: RegExp;
  level: RiskLevel;
  warning: string;
}

const DESTRUCTIVE_RULES: RiskRule[] = [
  {
    pattern: /\brm\s+(-[a-zA-Z]*r[a-zA-Z]*f|-[a-zA-Z]*f[a-zA-Z]*r|--recursive\s+--force)\b/i,
    level: 'destructive',
    warning: 'Permanently deletes files and subdirectories without asking or using the Recycle Bin.',
  },
  {
    pattern: /\bRemove-Item\b.*(-Recurse|-Force)\b/i,
    level: 'destructive',
    warning: 'Permanently removes items recursively. Always run with -WhatIf first to verify targets.',
  },
  {
    pattern: /\bgit\s+reset\s+--hard\b/i,
    level: 'destructive',
    warning: 'Discards all uncommitted changes permanently. Stash or commit before running.',
  },
  {
    pattern: /\bgit\s+clean\s+-[a-zA-Z]*f/i,
    level: 'destructive',
    warning: 'Deletes untracked files permanently from your working folder.',
  },
  {
    pattern: /\b(Format-Volume|diskpart|dd\s+if=|mkfs|Stop-Computer|shutdown\s+)/i,
    level: 'destructive',
    warning: 'Low-level system or power command that can cause data loss or interrupt running work.',
  },
  {
    pattern: /\bchmod\s+-R\s+777\b/i,
    level: 'destructive',
    warning: 'Grants full read/write/execute permission to every user recursively—unsafe on real systems.',
  },
  {
    pattern: /\bUnregister-ScheduledTask\b|\bcrontab\s+-r\b/i,
    level: 'destructive',
    warning: 'Removes scheduled automation jobs completely.',
  },
];

const MODIFY_RULES: RiskRule[] = [
  {
    pattern: /\b(Move-Item|Rename-Item|Copy-Item|New-Item|Set-Content|Add-Content|Out-File|Clear-Content|Export-Csv)\b/i,
    level: 'modify',
    warning: 'Creates, moves, renames, or updates files on your device.',
  },
  {
    pattern: /\b(mv|cp|mkdir|touch|rsync|tee|sed\s+-i|tar\s+-?[a-zA-Z]*c)\b/i,
    level: 'modify',
    warning: 'Writes or reorganizes files inside the target directory.',
  },
  {
    pattern: /\bgit\s+(init|add|commit|checkout|switch|merge|rebase|stash|branch\s+-[dD])\b/i,
    level: 'modify',
    warning: 'Updates Git repository state, branches, or commit history.',
  },
  {
    pattern: /\b(Register-ScheduledTask|Set-ScheduledTask|Start-Service|Stop-Service|Restart-Service|crontab)\b/i,
    level: 'modify',
    warning: 'Changes Windows background services or scheduled tasks.',
  },
  {
    pattern: /\b(systemctl\s+(start|stop|restart|enable|disable)|service\s+\S+\s+(start|stop|restart))\b/i,
    level: 'modify',
    warning: 'Modifies the state of a system service.',
  },
  {
    pattern: /(^|\s)>{1,2}(\s|$)/,
    level: 'modify',
    warning: 'Output redirection writes command output to a file (single > overwrites existing content).',
  },
];

const DRY_RUN_FLAGS = /(-WhatIf\b|--dry-run\b|-n\b)/i;

/**
 * Classifies a command string by risk level so beginners always see
 * whether a command only reads data, changes files/state, or can cause
 * irreversible loss.
 */
export function assessCommandRisk(command: string, undoHint?: string): RiskAssessment {
  const trimmed = command.trim();
  const isDryRun = DRY_RUN_FLAGS.test(trimmed);

  if (!trimmed) {
    return {
      level: 'safe',
      label: 'Read-only',
      reason: 'Enter or build a command to inspect its safety profile.',
      warnings: [],
      supportsDryRun: false,
    };
  }

  // If explicitly using a dry-run flag like -WhatIf or --dry-run, downgrade execution impact
  if (isDryRun && !/\brm\s+-[a-zA-Z]*rf\b/i.test(trimmed)) {
    return {
      level: 'safe',
      label: 'Dry-Run Preview',
      reason: 'Preview flag detected (-WhatIf / --dry-run). Shows what would happen without making changes.',
      warnings: ['Double-check every listed path before removing the preview flag and running for real.'],
      supportsDryRun: true,
      undoHint,
    };
  }

  const matchedDestructive = DESTRUCTIVE_RULES.filter((r) => r.pattern.test(trimmed));
  if (matchedDestructive.length > 0) {
    return {
      level: 'destructive',
      label: 'Destructive',
      reason: 'This command can permanently remove data or break existing state.',
      warnings: matchedDestructive.map((r) => r.warning),
      supportsDryRun: true,
      undoHint: undoHint ?? 'Use a backup, Git snapshot, or Recycle Bin move before proceeding.',
    };
  }

  const matchedModify = MODIFY_RULES.filter((r) => r.pattern.test(trimmed));
  if (matchedModify.length > 0) {
    return {
      level: 'modify',
      label: 'Modifies Device',
      reason: 'This command creates, updates, moves, or reconfigures local files or services.',
      warnings: matchedModify.map((r) => r.warning),
      supportsDryRun: true,
      undoHint,
    };
  }

  return {
    level: 'safe',
    label: 'Read-only',
    reason: 'Inspects files, status, or system information without modifying your device.',
    warnings: [],
    supportsDryRun: false,
  };
}
