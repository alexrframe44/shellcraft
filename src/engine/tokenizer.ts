import type { AnatomyToken, ShellKind, TokenRole } from '../types/shell';

interface TokenDoc {
  role?: TokenRole;
  summary: string;
  detail: string;
  equivalent?: {
    powershell?: string;
    bash?: string;
  };
}

const TOKEN_DICTIONARY: Record<string, TokenDoc> = {
  // PowerShell cmdlets
  'Get-ChildItem': {
    role: 'program',
    summary: 'List files & folders',
    detail: 'PowerShell Verb-Noun cmdlet that reads items in a directory. Often aliased as ls or dir.',
    equivalent: { bash: 'ls / find' },
  },
  'Move-Item': {
    role: 'program',
    summary: 'Move or relocate items',
    detail: 'Moves files or directories from one path to another. Supports -WhatIf to preview safely.',
    equivalent: { bash: 'mv' },
  },
  'Rename-Item': {
    role: 'program',
    summary: 'Rename a file or folder',
    detail: 'Updates an item’s name in place without moving it to another directory.',
    equivalent: { bash: 'mv old new' },
  },
  'Copy-Item': {
    role: 'program',
    summary: 'Copy files or folders',
    detail: 'Duplicates files or folders to a destination path, preserving the originals.',
    equivalent: { bash: 'cp / rsync' },
  },
  'New-Item': {
    role: 'program',
    summary: 'Create a file or directory',
    detail: 'Creates a new filesystem object based on -ItemType (Directory or File).',
    equivalent: { bash: 'mkdir / touch' },
  },
  'Where-Object': {
    role: 'program',
    summary: 'Filter pipeline objects',
    detail: 'Keeps only items passing the condition inside { ... }. PowerShell passes real objects, not plain text.',
    equivalent: { bash: 'grep / awk / find -name' },
  },
  'Sort-Object': {
    role: 'program',
    summary: 'Sort pipeline items',
    detail: 'Orders incoming objects by a named property such as Length or LastWriteTime.',
    equivalent: { bash: 'sort' },
  },
  'Select-Object': {
    role: 'program',
    summary: 'Pick specific fields or rows',
    detail: 'Limits output to selected properties or the first/last N entries.',
    equivalent: { bash: 'head / cut / awk' },
  },
  'ForEach-Object': {
    role: 'program',
    summary: 'Run action on each item',
    detail: 'Loops through every object coming across the pipe (|) using $_ for the current item.',
    equivalent: { bash: 'xargs / while read' },
  },
  'Get-NetTCPConnection': {
    role: 'program',
    summary: 'Inspect open TCP ports',
    detail: 'Lists active network sockets and listening ports with owning process IDs.',
    equivalent: { bash: 'ss -tulpn' },
  },
  'Get-Service': {
    role: 'program',
    summary: 'Query Windows services',
    detail: 'Shows background services and whether each one is Running or Stopped.',
    equivalent: { bash: 'systemctl status' },
  },
  'Restart-Service': {
    role: 'program',
    summary: 'Restart a service',
    detail: 'Cleanly stops and starts a Windows background service.',
    equivalent: { bash: 'sudo systemctl restart' },
  },
  'Get-PSDrive': {
    role: 'program',
    summary: 'Check disk & drive space',
    detail: 'Reports used and free storage across drives (FileSystem, Registry, Env).',
    equivalent: { bash: 'df -h' },
  },
  'Get-ComputerInfo': {
    role: 'program',
    summary: 'Collect system summary',
    detail: 'Reads OS version, hardware specs, and memory details into a structured object.',
    equivalent: { bash: 'uname -a && free -h' },
  },
  'Register-ScheduledTask': {
    role: 'program',
    summary: 'Schedule automated task',
    detail: 'Registers a recurring background job with Windows Task Scheduler.',
    equivalent: { bash: 'crontab -e' },
  },
  'New-ScheduledTaskAction': {
    role: 'program',
    summary: 'Define task command',
    detail: 'Specifies which executable or script Task Scheduler will launch.',
    equivalent: { bash: 'cron command field' },
  },
  'New-ScheduledTaskTrigger': {
    role: 'program',
    summary: 'Define task schedule',
    detail: 'Sets when and how often a scheduled task runs (e.g., -Daily -At 09:00).',
    equivalent: { bash: 'cron time expression' },
  },
  'Export-Csv': {
    role: 'program',
    summary: 'Save structured table to CSV',
    detail: 'Writes PowerShell objects directly into spreadsheet-friendly comma-separated text.',
    equivalent: { bash: 'awk / jq @csv' },
  },
  'Format-Table': {
    role: 'program',
    summary: 'Format output as table',
    detail: 'Arranges object properties into readable aligned columns for the screen.',
    equivalent: { bash: 'column -t' },
  },

  // Bash programs
  find: {
    role: 'program',
    summary: 'Search directory tree',
    detail: 'Walks folders recursively to locate files by name, type, size, or age.',
    equivalent: { powershell: 'Get-ChildItem -Recurse' },
  },
  ls: {
    role: 'program',
    summary: 'List directory contents',
    detail: 'Displays files and directories with optional details (-l), hidden files (-a), and readable sizes (-h).',
    equivalent: { powershell: 'Get-ChildItem' },
  },
  mv: {
    role: 'program',
    summary: 'Move or rename files',
    detail: 'Moves items into a folder or renames a single file. Pair with -n to prevent accidental overwrites.',
    equivalent: { powershell: 'Move-Item / Rename-Item' },
  },
  rsync: {
    role: 'program',
    summary: 'Smart file sync & backup',
    detail: 'Copies only changed files efficiently. Supports --dry-run to preview every transfer.',
    equivalent: { powershell: 'robocopy / Copy-Item' },
  },
  mkdir: {
    role: 'program',
    summary: 'Create directory',
    detail: 'Creates one or more folders. With -p it also creates missing parent folders safely.',
    equivalent: { powershell: 'New-Item -ItemType Directory' },
  },
  ss: {
    role: 'program',
    summary: 'Socket & port inspector',
    detail: 'Fast modern replacement for netstat showing listening TCP/UDP ports.',
    equivalent: { powershell: 'Get-NetTCPConnection' },
  },
  systemctl: {
    role: 'program',
    summary: 'Manage system services',
    detail: 'Controls systemd background services (status, start, stop, restart, enable).',
    equivalent: { powershell: 'Get-Service / Restart-Service' },
  },
  df: {
    role: 'program',
    summary: 'Disk free space report',
    detail: 'Displays available and used space on mounted filesystems.',
    equivalent: { powershell: 'Get-PSDrive -PSProvider FileSystem' },
  },
  du: {
    role: 'program',
    summary: 'Directory disk usage',
    detail: 'Measures how much disk space specific files or subfolders consume.',
    equivalent: { powershell: 'Measure-Object -Property Length -Sum' },
  },
  sort: {
    role: 'program',
    summary: 'Sort text lines',
    detail: 'Orders lines alphabetically or numerically (-h for human sizes, -r for reverse).',
    equivalent: { powershell: 'Sort-Object' },
  },
  head: {
    role: 'program',
    summary: 'Show first N lines',
    detail: 'Limits long output to the top entries (-n 10 shows 10 lines).',
    equivalent: { powershell: 'Select-Object -First 10' },
  },
  crontab: {
    role: 'program',
    summary: 'Manage cron schedules',
    detail: 'Lists, edits, or installs recurring background jobs on Linux.',
    equivalent: { powershell: 'Register-ScheduledTask' },
  },
  uname: {
    role: 'program',
    summary: 'Print OS & kernel info',
    detail: 'Shows operating system name, hostname, and kernel architecture.',
    equivalent: { powershell: 'Get-ComputerInfo' },
  },
  echo: {
    role: 'program',
    summary: 'Print text to output',
    detail: 'Writes its arguments directly to standard output (stdout).',
    equivalent: { powershell: 'Write-Output' },
  },
  git: {
    role: 'program',
    summary: 'Version control system',
    detail: 'Tracks code history, branches, diffs, and commits in a local repository.',
    equivalent: { powershell: 'git (same CLI)', bash: 'git (same CLI)' },
  },

  // Git subcommands
  init: {
    role: 'subcommand',
    summary: 'Initialize new repo',
    detail: 'Creates a hidden .git folder to begin tracking versions in this directory.',
  },
  status: {
    role: 'subcommand',
    summary: 'Inspect working tree',
    detail: 'Shows staged, unstaged, and untracked files with zero risk.',
  },
  add: {
    role: 'subcommand',
    summary: 'Stage changes',
    detail: 'Places file snapshots into the staging area ready for the next commit.',
  },
  commit: {
    role: 'subcommand',
    summary: 'Save snapshot commit',
    detail: 'Records staged changes permanently in history with a descriptive message.',
  },
  log: {
    role: 'subcommand',
    summary: 'Browse commit history',
    detail: 'Lists past commits from newest to oldest.',
  },
  switch: {
    role: 'subcommand',
    summary: 'Create or switch branch',
    detail: 'Moves HEAD to a branch so experiments stay isolated from main.',
  },

  // Common flags & parameters
  '-Path': { role: 'flag', summary: 'Target path parameter', detail: 'Specifies the starting directory or file.' },
  '-Destination': { role: 'flag', summary: 'Target destination', detail: 'Where moved or copied files should land.' },
  '-Filter': { role: 'flag', summary: 'Filename wildcard filter', detail: 'Filters items fast at the filesystem level (e.g., *.jpg).' },
  '-Recurse': { role: 'flag', summary: 'Include subfolders', detail: 'Walks through nested directories automatically.' },
  '-File': { role: 'flag', summary: 'Files only', detail: 'Excludes folders so commands only act on real files.' },
  '-WhatIf': { role: 'flag', summary: 'Safe dry-run preview', detail: 'Simulates the command and prints what would change—nothing is modified!' },
  '-Force': { role: 'flag', summary: 'Bypass safety prompt / include hidden', detail: 'Overrides default confirmations or reveals hidden files. Double-check targets.' },
  '-Descending': { role: 'flag', summary: 'Sort largest/newest first', detail: 'Reverses sort order from default ascending.' },
  '-First': { role: 'flag', summary: 'Limit to top N results', detail: 'Stops after emitting the requested number of items.' },
  '-Property': { role: 'flag', summary: 'Object field name', detail: 'Chooses which property to sort or select (e.g., Length, Name).' },
  '-State': { role: 'flag', summary: 'Filter connection state', detail: 'Selects sockets in a specific TCP state like Listen.' },
  '-Name': { role: 'flag', summary: 'Resource name', detail: 'Specifies the service or item name to query or modify.' },
  '-NoTypeInformation': { role: 'flag', summary: 'Clean CSV header', detail: 'Omits PowerShell’s extra #TYPE metadata line from the exported CSV.' },
  '-TaskName': { role: 'flag', summary: 'Scheduled task label', detail: 'Human-readable name shown inside Windows Task Scheduler.' },
  '-AutoSize': { role: 'flag', summary: 'Tight column widths', detail: 'Adjusts table columns to fit contents cleanly.' },
  '-p': { role: 'flag', summary: 'Create parent folders', detail: 'Silently succeeds if the folder already exists and builds missing parents.' },
  '-n': { role: 'flag', summary: 'Count / no-clobber', detail: 'Prevents overwriting existing files (mv -n) or sets line count (head -n).' },
  '-m': { role: 'flag', summary: 'Inline commit message', detail: 'Supplies the short summary describing what changed in this commit.' },
  '-c': { role: 'flag', summary: 'Create new branch', detail: 'With git switch -c, creates the branch and switches into it immediately.' },
  '--oneline': { role: 'flag', summary: 'Compact one-line view', detail: 'Shows one concise line per commit (short hash + message).' },
  '--graph': { role: 'flag', summary: 'ASCII branch graph', detail: 'Draws lines showing how branches diverge and merge.' },
  '--dry-run': { role: 'flag', summary: 'Safe preview mode', detail: 'Shows every file that would be copied or changed without touching disk.' },
  '-avh': { role: 'flag', summary: 'Archive + verbose + human sizes', detail: '-a preserves timestamps/permissions, -v lists each file, -h shows KB/MB/GB.' },
  '-tulpn': { role: 'flag', summary: 'TCP/UDP listening ports + PIDs', detail: 'Shows TCP (-t), UDP (-u), Listening (-l), owning Program (-p), Numeric ports (-n).' },
  '-h': { role: 'flag', summary: 'Human-readable units', detail: 'Displays sizes like 4.2G and 180M instead of raw byte counts.' },
  '-hr': { role: 'flag', summary: 'Human-size reverse sort', detail: 'Orders largest human-readable sizes (G > M > K) at the top.' },
  '-s': { role: 'flag', summary: 'Short / summary output', detail: 'Condenses output to one compact line per item.' },
  '-sb': { role: 'flag', summary: 'Short status + branch', detail: 'Displays current branch plus concise modified/untracked markers.' },
  '-maxdepth': { role: 'flag', summary: 'Limit folder depth', detail: 'Prevents find from diving deeper than the specified level.' },
  '-name': { role: 'flag', summary: 'Match filename pattern', detail: 'Uses glob wildcards like *.jpg to match filenames.' },
  '-type': { role: 'flag', summary: 'Match entry type', detail: 'f matches regular files; d matches directories.' },
  '-exec': { role: 'flag', summary: 'Run command per match', detail: 'Executes the following command for each file found (ending with \\; or +).' },
  '|': { role: 'pipe', summary: 'Pipe output forward', detail: 'Feeds the result of the left command directly into the input of the right command.' },
  '&&': { role: 'operator', summary: 'Run next if previous succeeds', detail: 'Chains two commands—only runs the right side if the left side exits with code 0.' },
  ';': { role: 'operator', summary: 'Sequential separator', detail: 'Runs the next command regardless of whether the previous command succeeded.' },
  '>': { role: 'operator', summary: 'Redirect & overwrite file', detail: 'Captures command output into a file, replacing any previous file content.' },
  '>>': { role: 'operator', summary: 'Redirect & append file', detail: 'Appends command output to the end of a file without deleting prior lines.' },
};

/**
 * Splits a shell command into raw tokens while respecting single quotes,
 * double quotes, curly braces (PowerShell script blocks), and pipe/operator chars.
 */
export function splitCommandTokens(command: string): string[] {
  const tokens: string[] = [];
  let i = 0;
  const len = command.length;

  while (i < len) {
    while (i < len && /\s/.test(command[i])) i++;
    if (i >= len) break;

    const ch = command[i];

    // Two-character operators
    if (
      (ch === '&' && command[i + 1] === '&') ||
      (ch === '|' && command[i + 1] === '|') ||
      (ch === '>' && command[i + 1] === '>')
    ) {
      tokens.push(command.slice(i, i + 2));
      i += 2;
      continue;
    }

    // Single-character operators
    if (ch === '|' || ch === ';' || ch === '>') {
      tokens.push(ch);
      i++;
      continue;
    }

    // PowerShell script block { ... }
    if (ch === '{') {
      let depth = 0;
      const start = i;
      while (i < len) {
        if (command[i] === '{') depth++;
        else if (command[i] === '}') {
          depth--;
          if (depth === 0) {
            i++;
            break;
          }
        }
        i++;
      }
      tokens.push(command.slice(start, i));
      continue;
    }

    // Quoted strings (can be embedded inside an argument)
    let buf = '';
    while (i < len && !/\s/.test(command[i])) {
      const c = command[i];
      if (c === '|' || c === ';' || c === '>') break;
      if (c === '&' && command[i + 1] === '&') break;

      if (c === "'" || c === '"') {
        const quote = c;
        buf += c;
        i++;
        while (i < len) {
          buf += command[i];
          if (command[i] === quote) {
            // PowerShell escaped '' inside single quotes
            if (quote === "'" && command[i + 1] === "'") {
              buf += command[i + 1];
              i += 2;
              continue;
            }
            // Backslash-escaped quote inside double quotes
            if (quote === '"' && command[i - 1] === '\\') {
              i++;
              continue;
            }
            i++;
            break;
          }
          i++;
        }
      } else {
        buf += c;
        i++;
      }
    }

    if (buf.length > 0) {
      tokens.push(buf);
    }
  }

  return tokens;
}

function isPathLike(raw: string): boolean {
  const unquoted = raw.replace(/^['"]|['"]$/g, '');
  return (
    /^[a-zA-Z]:\\/.test(unquoted) ||
    unquoted.startsWith('/mnt/') ||
    unquoted.startsWith('./') ||
    unquoted.startsWith('~/') ||
    unquoted.startsWith('/') ||
    unquoted.includes('\\')
  );
}

/**
 * Produces annotated anatomy tokens for any PowerShell or Bash command so the
 * side panel can highlight and explain every part interactively.
 */
export function analyzeCommand(command: string, shell: ShellKind): AnatomyToken[] {
  const rawTokens = splitCommandTokens(command.trim());
  const result: AnatomyToken[] = [];

  let expectingCommand = true;
  let previousToken = '';

  for (const raw of rawTokens) {
    const dict = TOKEN_DICTIONARY[raw];

    if (raw === '|' || raw === '&&' || raw === '||' || raw === ';' || raw === '>' || raw === '>>') {
      result.push({
        text: raw,
        role: raw === '|' ? 'pipe' : 'operator',
        summary: dict?.summary ?? 'Shell operator',
        detail: dict?.detail ?? 'Controls how commands are chained or where output goes.',
        equivalent: dict?.equivalent,
      });
      expectingCommand = true;
      previousToken = raw;
      continue;
    }

    if (expectingCommand) {
      result.push({
        text: raw,
        role: 'program',
        summary: dict?.summary ?? (shell === 'powershell' ? 'PowerShell command' : 'Shell command'),
        detail:
          dict?.detail ??
          `Executable or cmdlet invoked in ${shell === 'powershell' ? 'PowerShell' : 'Bash'}.`,
        equivalent: dict?.equivalent,
      });
      expectingCommand = false;
      previousToken = raw;
      continue;
    }

    if (raw.startsWith('$')) {
      result.push({
        text: raw,
        role: 'variable',
        summary: raw === '$_' ? 'Current pipeline item' : 'Shell variable',
        detail:
          raw === '$_'
            ? 'Built-in PowerShell automatic variable holding the object currently passing through the pipe.'
            : 'References a stored value (e.g., folder path, command output, or loop item).',
      });
      previousToken = raw;
      continue;
    }

    if (raw.startsWith('{') && raw.endsWith('}')) {
      result.push({
        text: raw,
        role: 'variable',
        summary: 'Script block condition/action',
        detail: 'PowerShell evaluates this code block for every object flowing through the pipe.',
      });
      previousToken = raw;
      continue;
    }

    if (dict && dict.role === 'subcommand' && (previousToken === 'git' || previousToken === 'systemctl')) {
      result.push({
        text: raw,
        role: 'subcommand',
        summary: dict.summary,
        detail: dict.detail,
        equivalent: dict.equivalent,
      });
      previousToken = raw;
      continue;
    }

    if (raw.startsWith('-') && raw.length > 1) {
      result.push({
        text: raw,
        role: 'flag',
        summary: dict?.summary ?? 'Option flag',
        detail: dict?.detail ?? `Modifies how the command behaves. Check with ${shell === 'powershell' ? 'Get-Help' : 'man'}.`,
        equivalent: dict?.equivalent,
      });
      previousToken = raw;
      continue;
    }

    if (isPathLike(raw)) {
      result.push({
        text: raw,
        role: 'path',
        summary: shell === 'powershell' ? 'Windows path' : 'Filesystem path',
        detail:
          shell === 'powershell'
            ? 'Target file or folder path on your Windows drive. Quotes protect spaces inside folder names.'
            : 'Target path in POSIX format (Windows drives mount under /mnt/c inside WSL2).',
      });
      previousToken = raw;
      continue;
    }

    if ((raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))) {
      result.push({
        text: raw,
        role: 'string',
        summary: 'Quoted literal value',
        detail: 'Quotes keep spaces and special characters grouped together as one single argument.',
      });
      previousToken = raw;
      continue;
    }

    result.push({
      text: raw,
      role: 'value',
      summary: dict?.summary ?? 'Argument value',
      detail: dict?.detail ?? 'Input value passed to the preceding flag or command.',
      equivalent: dict?.equivalent,
    });
    previousToken = raw;
  }

  return result;
}
