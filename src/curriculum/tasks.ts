import { formatPathForShell, quoteArg, toBashPath } from '../engine/commandBuilder';
import type { TaskDefinition } from '../types/shell';

export interface DomainMeta {
  id: 'files' | 'git' | 'automation' | 'server';
  label: string;
  description: string;
}

export const DOMAINS: DomainMeta[] = [
  { id: 'files', label: 'Files & Photos', description: 'Organize, rename, and inspect local folders safely' },
  { id: 'git', label: 'Git & Coding', description: 'Version control, commits, and safe branch workflows' },
  { id: 'automation', label: 'Automation', description: 'Backups, scheduled jobs, and system reports' },
  { id: 'server', label: 'Server & Admin', description: 'Open ports, services, and resource health' },
];

export const TASK_CURRICULUM: TaskDefinition[] = [
  // === FILES & PHOTOS ===
  {
    id: 'files-organize-photos',
    domain: 'files',
    title: 'Organize Photos by Extension',
    shortDescription: 'Move matching photos from a messy folder into a dedicated subfolder.',
    learningGoal: 'Combine file discovery, piping (|), and safe dry-run previews before moving files.',
    difficulty: 'Beginner',
    riskHint: 'modify',
    undoHint: 'Move files back to the source folder, or reset snapshot in sandbox mode.',
    parameters: [
      {
        id: 'source',
        label: 'Source Folder',
        type: 'path',
        description: 'Folder containing unorganized media files.',
        defaultValue: 'C:\\Users\\Alex\\Pictures\\Inbox',
      },
      {
        id: 'extension',
        label: 'File Type',
        type: 'select',
        description: 'Which extension to filter and move.',
        defaultValue: '.jpg',
        options: [
          { label: 'JPEG Photos (.jpg)', value: '.jpg' },
          { label: 'PNG Images (.png)', value: '.png' },
          { label: 'Videos (.mp4)', value: '.mp4' },
        ],
      },
      {
        id: 'destination',
        label: 'Destination Folder',
        type: 'path',
        description: 'Target folder where matched files will be placed.',
        defaultValue: 'C:\\Users\\Alex\\Pictures\\Sorted',
      },
    ],
    challenge: {
      prompt: 'Fill in the flag that lets PowerShell (or mv) show or avoid destructive overwrites:',
      blankTarget: { powershell: '-Destination', bash: '-n' },
      hint: 'PowerShell uses a named destination parameter; Bash uses -n (no-clobber).',
      explanation: 'Explicit target flags prevent accidental overwrites and make batch commands self-documenting.',
    },
    buildCommand: (shell, v) => {
      const src = formatPathForShell(String(v.source), shell);
      const dst = formatPathForShell(String(v.destination), shell);
      const ext = String(v.extension);
      if (shell === 'powershell') {
        return `Get-ChildItem -Path ${quoteArg(src, shell)} -Filter ${quoteArg(`*${ext}`, shell)} -File | Move-Item -Destination ${quoteArg(dst, shell)}`;
      }
      return `mkdir -p ${quoteArg(dst, shell)} && find ${quoteArg(src, shell)} -maxdepth 1 -type f -name ${quoteArg(`*${ext}`, shell)} -exec mv -n {} ${quoteArg(dst, shell)} \\;`;
    },
    buildDryRunCommand: (shell, v) => {
      const src = formatPathForShell(String(v.source), shell);
      const dst = formatPathForShell(String(v.destination), shell);
      const ext = String(v.extension);
      if (shell === 'powershell') {
        return `Get-ChildItem -Path ${quoteArg(src, shell)} -Filter ${quoteArg(`*${ext}`, shell)} -File | Move-Item -Destination ${quoteArg(dst, shell)} -WhatIf`;
      }
      return `find ${quoteArg(src, shell)} -maxdepth 1 -type f -name ${quoteArg(`*${ext}`, shell)} -exec echo mv -n {} ${quoteArg(dst, shell)} \\;`;
    },
  },
  {
    id: 'files-batch-rename',
    domain: 'files',
    title: 'Batch Rename with Prefix',
    shortDescription: 'Add a consistent prefix to all matching files in one command.',
    learningGoal: 'Understand how loops process each file object using $_ in PowerShell or shell loops in Bash.',
    difficulty: 'Intermediate',
    riskHint: 'modify',
    undoHint: 'Preview first with -WhatIf, or strip the prefix back off.',
    parameters: [
      {
        id: 'folder',
        label: 'Target Folder',
        type: 'path',
        description: 'Directory whose files will receive the prefix.',
        defaultValue: 'C:\\Users\\Alex\\Pictures\\Inbox',
      },
      {
        id: 'pattern',
        label: 'Match Pattern',
        type: 'text',
        description: 'Wildcard matching files to rename.',
        defaultValue: '*.jpg',
      },
      {
        id: 'prefix',
        label: 'Prefix to Add',
        type: 'text',
        description: 'Text added before each original filename.',
        defaultValue: '2026_trip_',
      },
    ],
    challenge: {
      prompt: 'Enter the cmdlet/command responsible for renaming each item:',
      blankTarget: { powershell: 'Rename-Item', bash: 'mv' },
      hint: 'In PowerShell, Verb-Noun is Rename-Item. In Bash, moving to a new name renames it.',
      explanation: 'Unix/Linux treats rename and move as the same mv operation; PowerShell separates them for clarity.',
    },
    buildCommand: (shell, v) => {
      const folder = formatPathForShell(String(v.folder), shell);
      const pattern = String(v.pattern);
      const prefix = String(v.prefix);
      if (shell === 'powershell') {
        return `Get-ChildItem -Path ${quoteArg(folder, shell)} -Filter ${quoteArg(pattern, shell)} -File | Rename-Item -NewName { ${quoteArg(prefix, shell)} + $_.Name }`;
      }
      return `for f in ${quoteArg(folder, shell)}/${pattern}; do mv -n "$f" ${quoteArg(folder, shell)}/${quoteArg(prefix, shell)}"$(basename "$f")"; done`;
    },
    buildDryRunCommand: (shell, v) => {
      const folder = formatPathForShell(String(v.folder), shell);
      const pattern = String(v.pattern);
      const prefix = String(v.prefix);
      if (shell === 'powershell') {
        return `Get-ChildItem -Path ${quoteArg(folder, shell)} -Filter ${quoteArg(pattern, shell)} -File | Rename-Item -NewName { ${quoteArg(prefix, shell)} + $_.Name } -WhatIf`;
      }
      return `find ${quoteArg(folder, shell)} -maxdepth 1 -type f -name ${quoteArg(pattern, shell)} -exec echo rename prefix ${quoteArg(prefix, shell)} {} \\;`;
    },
  },
  {
    id: 'files-largest',
    domain: 'files',
    title: 'Find Largest Files',
    shortDescription: 'Quickly locate the biggest files eating up your drive space.',
    learningGoal: 'Practice safe read-only pipelines: list → sort descending → limit top N results.',
    difficulty: 'Beginner',
    riskHint: 'safe',
    parameters: [
      {
        id: 'folder',
        label: 'Folder to Scan',
        type: 'path',
        description: 'Starting directory for the size scan.',
        defaultValue: 'C:\\Users\\Alex',
      },
      {
        id: 'limit',
        label: 'Top Results',
        type: 'number',
        description: 'How many largest files to display.',
        defaultValue: 5,
        min: 1,
        max: 25,
      },
      {
        id: 'recurse',
        label: 'Include Subfolders',
        type: 'toggle',
        description: 'Scan nested directories recursively.',
        defaultValue: true,
      },
    ],
    challenge: {
      prompt: 'Enter the flag that puts the largest files at the top of the list:',
      blankTarget: { powershell: '-Descending', bash: '-hr' },
      hint: 'PowerShell spells out the direction; Bash combines -h (human) and -r (reverse).',
      explanation: 'Sorting descending ensures the biggest disk consumers appear immediately in the first lines.',
    },
    buildCommand: (shell, v) => {
      const folder = formatPathForShell(String(v.folder), shell);
      const limit = Number(v.limit) || 5;
      const recurse = Boolean(v.recurse);
      if (shell === 'powershell') {
        const recFlag = recurse ? ' -Recurse' : '';
        return `Get-ChildItem -Path ${quoteArg(folder, shell)}${recFlag} -File | Sort-Object -Property Length -Descending | Select-Object -First ${limit} Name, Length`;
      }
      const depth = recurse ? '' : ' -maxdepth 1';
      return `find ${quoteArg(folder, shell)}${depth} -type f -exec du -h {} + | sort -hr | head -n ${limit}`;
    },
  },

  // === GIT & CODING ===
  {
    id: 'git-init-commit',
    domain: 'git',
    title: 'Initialize Repo & First Commit',
    shortDescription: 'Turn a project folder into a Git repository and save an initial snapshot.',
    learningGoal: 'Learn the 3-step Git foundation: init → stage (add) → commit with a message.',
    difficulty: 'Beginner',
    riskHint: 'modify',
    undoHint: 'Remove the hidden .git folder to undo initialization safely.',
    parameters: [
      {
        id: 'message',
        label: 'Commit Message',
        type: 'text',
        description: 'Short description for the first snapshot.',
        defaultValue: 'Initial project snapshot',
      },
      {
        id: 'stageAll',
        label: 'Stage All Files',
        type: 'toggle',
        description: 'Include all current files in the initial commit.',
        defaultValue: true,
      },
    ],
    challenge: {
      prompt: 'Which flag lets you write the commit message inline?',
      blankTarget: { powershell: '-m', bash: '-m' },
      hint: 'A single letter short for "message".',
      explanation: 'Without -m, Git opens a terminal text editor (like Vim), which often surprises beginners.',
    },
    buildCommand: (shell, v) => {
      const msg = String(v.message || 'Initial commit');
      const stageAll = Boolean(v.stageAll);
      if (stageAll) {
        return `git init && git add . && git commit -m ${quoteArg(msg, shell)}`;
      }
      return `git init && git status`;
    },
  },
  {
    id: 'git-status-log',
    domain: 'git',
    title: 'Inspect Status & History',
    shortDescription: 'Check modified files and visualize recent commits cleanly.',
    learningGoal: 'Build the habit of running read-only Git checks before making changes.',
    difficulty: 'Beginner',
    riskHint: 'safe',
    parameters: [
      {
        id: 'count',
        label: 'Commits to Show',
        type: 'number',
        description: 'Number of recent commits to display.',
        defaultValue: 5,
        min: 1,
        max: 20,
      },
      {
        id: 'graph',
        label: 'Show Branch Graph',
        type: 'toggle',
        description: 'Render ASCII lines showing branch splits and merges.',
        defaultValue: true,
      },
    ],
    challenge: {
      prompt: 'Enter the git log flag that compresses each commit into one compact line:',
      blankTarget: { powershell: '--oneline', bash: '--oneline' },
      hint: 'Starts with two dashes and literally means "one line".',
      explanation: '--oneline keeps history readable inside a single terminal screen instead of scrolling pages.',
    },
    buildCommand: (_shell, v) => {
      const count = Number(v.count) || 5;
      const graphFlag = v.graph ? ' --graph' : '';
      return `git status -sb && git log --oneline${graphFlag} -n ${count}`;
    },
  },
  {
    id: 'git-branch-switch',
    domain: 'git',
    title: 'Create Feature Branch',
    shortDescription: 'Start experimenting on an isolated branch without risking main.',
    learningGoal: 'Use the modern git switch command to separate work safely.',
    difficulty: 'Beginner',
    riskHint: 'modify',
    undoHint: 'Switch back anytime with git switch main.',
    parameters: [
      {
        id: 'branchName',
        label: 'New Branch Name',
        type: 'text',
        description: 'Use lowercase letters and hyphens (no spaces).',
        defaultValue: 'feature/photo-tags',
      },
    ],
    challenge: {
      prompt: 'Which flag tells git switch to CREATE the branch before switching to it?',
      blankTarget: { powershell: '-c', bash: '-c' },
      hint: 'Short for "create".',
      explanation: 'git switch -c creates and activates a new branch in one step, replacing the older checkout -b.',
    },
    buildCommand: (shell, v) => {
      const branch = String(v.branchName || 'feature/experiment').replace(/\s+/g, '-');
      return `git switch -c ${quoteArg(branch, shell)}`;
    },
  },

  // === AUTOMATION & SCRIPTS ===
  {
    id: 'auto-backup-folder',
    domain: 'automation',
    title: 'Backup Folder to Archive',
    shortDescription: 'Copy a working directory to a backup destination with dry-run support.',
    learningGoal: 'Master recursive backups and always verify transfer lists before writing.',
    difficulty: 'Beginner',
    riskHint: 'modify',
    undoHint: 'Originals remain untouched; delete the backup copy if not needed.',
    parameters: [
      {
        id: 'source',
        label: 'Folder to Back Up',
        type: 'path',
        description: 'Source directory containing important files.',
        defaultValue: 'C:\\Users\\Alex\\Documents',
      },
      {
        id: 'destination',
        label: 'Backup Destination',
        type: 'path',
        description: 'Target directory for the backup copy.',
        defaultValue: 'C:\\Users\\Alex\\Backups\\Docs_2026',
      },
      {
        id: 'recurse',
        label: 'Include Subfolders',
        type: 'toggle',
        description: 'Copy nested folder structures recursively.',
        defaultValue: true,
      },
    ],
    challenge: {
      prompt: 'Enter the flag that includes all nested subfolders and preserves backup structure:',
      blankTarget: { powershell: '-Recurse', bash: '-avh' },
      hint: 'PowerShell uses -Recurse; rsync bundles archive, verbose, and human sizes as -avh.',
      explanation: 'Without recursive/archive flags, backups skip subfolders or lose file timestamps.',
    },
    buildCommand: (shell, v) => {
      const src = formatPathForShell(String(v.source), shell);
      const dst = formatPathForShell(String(v.destination), shell);
      const rec = Boolean(v.recurse);
      if (shell === 'powershell') {
        return `Copy-Item -Path ${quoteArg(src, shell)} -Destination ${quoteArg(dst, shell)}${rec ? ' -Recurse' : ''}`;
      }
      return `rsync -avh ${quoteArg(`${toBashPath(src)}/`, shell)} ${quoteArg(toBashPath(dst), shell)}`;
    },
    buildDryRunCommand: (shell, v) => {
      const src = formatPathForShell(String(v.source), shell);
      const dst = formatPathForShell(String(v.destination), shell);
      const rec = Boolean(v.recurse);
      if (shell === 'powershell') {
        return `Copy-Item -Path ${quoteArg(src, shell)} -Destination ${quoteArg(dst, shell)}${rec ? ' -Recurse' : ''} -WhatIf`;
      }
      return `rsync -avh --dry-run ${quoteArg(`${toBashPath(src)}/`, shell)} ${quoteArg(toBashPath(dst), shell)}`;
    },
  },
  {
    id: 'auto-schedule-task',
    domain: 'automation',
    title: 'Schedule Daily Backup Job',
    shortDescription: 'Register a daily recurring script using Windows Task Scheduler (or cron).',
    learningGoal: 'See how OS task schedulers pair an action (what to run) with a trigger (when to run).',
    difficulty: 'Intermediate',
    riskHint: 'modify',
    undoHint: 'Remove later with Unregister-ScheduledTask -TaskName <name>.',
    parameters: [
      {
        id: 'taskName',
        label: 'Task Name',
        type: 'text',
        description: 'Friendly label visible in Task Scheduler.',
        defaultValue: 'DailyDocsBackup',
      },
      {
        id: 'time',
        label: 'Run Time (24h)',
        type: 'select',
        description: 'Daily start time for the automation job.',
        defaultValue: '09:00',
        options: [
          { label: '06:00 (Morning)', value: '06:00' },
          { label: '09:00 (Work Start)', value: '09:00' },
          { label: '22:00 (Nightly)', value: '22:00' },
        ],
      },
      {
        id: 'script',
        label: 'Script Path',
        type: 'path',
        description: 'Script file executed on schedule.',
        defaultValue: 'C:\\Users\\Alex\\Scripts\\backup.ps1',
      },
    ],
    challenge: {
      prompt: 'Enter the parameter name that sets the friendly label in Task Scheduler:',
      blankTarget: { powershell: '-TaskName', bash: 'crontab' },
      hint: 'PowerShell names the job with -TaskName; Linux edits jobs with crontab.',
      explanation: 'Always name scheduled tasks clearly so future-you knows why a background job exists.',
    },
    buildCommand: (shell, v) => {
      const name = String(v.taskName || 'DailyDocsBackup');
      const time = String(v.time || '09:00');
      const [hh, mm] = time.split(':');
      const script = formatPathForShell(String(v.script), shell);
      if (shell === 'powershell') {
        return `Register-ScheduledTask -TaskName ${quoteArg(name, shell)} -Action (New-ScheduledTaskAction -Execute 'pwsh.exe' -Argument ${quoteArg(`-File "${script}"`, shell)}) -Trigger (New-ScheduledTaskTrigger -Daily -At ${quoteArg(time, shell)})`;
      }
      return `echo ${quoteArg(`${Number(mm)} ${Number(hh)} * * * ${script}`, shell)} > /tmp/${name}.cron && crontab /tmp/${name}.cron`;
    },
    buildDryRunCommand: (shell, v) => {
      const name = String(v.taskName || 'DailyDocsBackup');
      const time = String(v.time || '09:00');
      const script = formatPathForShell(String(v.script), shell);
      if (shell === 'powershell') {
        return `Register-ScheduledTask -TaskName ${quoteArg(name, shell)} -Action (New-ScheduledTaskAction -Execute 'pwsh.exe' -Argument ${quoteArg(`-File "${script}"`, shell)}) -Trigger (New-ScheduledTaskTrigger -Daily -At ${quoteArg(time, shell)}) -WhatIf`;
      }
      return `echo ${quoteArg(`PREVIEW cron schedule (${time} daily): ${script}`, shell)}`;
    },
  },
  {
    id: 'auto-export-report',
    domain: 'automation',
    title: 'Export Folder Report to CSV',
    shortDescription: 'Generate a spreadsheet-ready CSV inventory of files inside a folder.',
    learningGoal: 'Understand how PowerShell exports structured objects straight to CSV with zero fragile string parsing.',
    difficulty: 'Beginner',
    riskHint: 'modify',
    undoHint: 'Delete the generated report CSV if no longer needed.',
    parameters: [
      {
        id: 'source',
        label: 'Folder to Report',
        type: 'path',
        description: 'Directory to inventory.',
        defaultValue: 'C:\\Users\\Alex\\Documents',
      },
      {
        id: 'output',
        label: 'Output CSV Path',
        type: 'path',
        description: 'File path where the report will be saved.',
        defaultValue: 'C:\\Users\\Alex\\Documents\\inventory.csv',
      },
    ],
    challenge: {
      prompt: 'Enter the flag that keeps PowerShell’s CSV header clean for Excel:',
      blankTarget: { powershell: '-NoTypeInformation', bash: '>' },
      hint: 'PowerShell omits extra #TYPE headers with -NoTypeInformation; Bash saves output with >.',
      explanation: 'Clean exports let non-technical teammates open your terminal reports directly in spreadsheets.',
    },
    buildCommand: (shell, v) => {
      const src = formatPathForShell(String(v.source), shell);
      const out = formatPathForShell(String(v.output), shell);
      if (shell === 'powershell') {
        return `Get-ChildItem -Path ${quoteArg(src, shell)} -File | Select-Object Name, Length, LastWriteTime | Export-Csv -Path ${quoteArg(out, shell)} -NoTypeInformation`;
      }
      return `ls -lh ${quoteArg(src, shell)} > ${quoteArg(out, shell)}`;
    },
  },

  // === SERVER & SYSTEM ADMIN ===
  {
    id: 'server-open-ports',
    domain: 'server',
    title: 'Inspect Listening Ports',
    shortDescription: 'See which apps and local servers are listening for network connections.',
    learningGoal: 'Diagnose "port already in use" errors and verify what your PC exposes.',
    difficulty: 'Beginner',
    riskHint: 'safe',
    parameters: [
      {
        id: 'state',
        label: 'Connection State',
        type: 'select',
        description: 'Filter sockets by connection state.',
        defaultValue: 'Listen',
        options: [
          { label: 'Listening Ports', value: 'Listen' },
          { label: 'Active Established', value: 'Established' },
        ],
      },
    ],
    challenge: {
      prompt: 'Enter the command (or flag set) used to list listening TCP ports:',
      blankTarget: { powershell: '-State', bash: '-tulpn' },
      hint: 'PowerShell filters with -State; Linux admins memorize ss -tulpn.',
      explanation: 'Inspecting open ports is the fastest first check whenever a local server or web app refuses to start.',
    },
    buildCommand: (shell, v) => {
      const state = String(v.state || 'Listen');
      if (shell === 'powershell') {
        return `Get-NetTCPConnection -State ${state} | Select-Object LocalAddress, LocalPort, OwningProcess | Format-Table -AutoSize`;
      }
      return state === 'Listen' ? 'ss -tulpn' : 'ss -tunp state established';
    },
  },
  {
    id: 'server-service-check',
    domain: 'server',
    title: 'Check & Restart Service',
    shortDescription: 'Inspect background service status or safely restart a local service.',
    learningGoal: 'Check service state first before issuing a restart command.',
    difficulty: 'Intermediate',
    riskHint: 'safe',
    undoHint: 'If a service fails to start, inspect logs with Event Viewer or journalctl.',
    parameters: [
      {
        id: 'serviceName',
        label: 'Service Name',
        type: 'select',
        description: 'Target background service.',
        defaultValue: 'Spooler',
        options: [
          { label: 'Print Spooler (Spooler)', value: 'Spooler' },
          { label: 'SSH Server (sshd)', value: 'sshd' },
          { label: 'Windows Update (wuauserv)', value: 'wuauserv' },
        ],
      },
      {
        id: 'restart',
        label: 'Restart Service',
        type: 'toggle',
        description: 'Leave off to inspect status only (safe). Toggle on to restart.',
        defaultValue: false,
      },
    ],
    challenge: {
      prompt: 'Enter the command that inspects service status without stopping anything:',
      blankTarget: { powershell: 'Get-Service', bash: 'systemctl' },
      hint: 'Always check state first with a Get- cmdlet or systemctl.',
      explanation: 'Reading status before restarting avoids disrupting healthy background workloads.',
    },
    buildCommand: (shell, v) => {
      const svc = String(v.serviceName || 'Spooler');
      const doRestart = Boolean(v.restart);
      if (shell === 'powershell') {
        return doRestart ? `Restart-Service -Name ${svc}` : `Get-Service -Name ${svc}`;
      }
      return doRestart ? `systemctl restart ${svc}` : `systemctl status ${svc}`;
    },
    buildDryRunCommand: (shell, v) => {
      const svc = String(v.serviceName || 'Spooler');
      if (shell === 'powershell') {
        return `Restart-Service -Name ${svc} -WhatIf`;
      }
      return `systemctl status ${svc}`;
    },
  },
  {
    id: 'server-disk-health',
    domain: 'server',
    title: 'Check Disk & Drive Space',
    shortDescription: 'Measure used vs. free storage across system drives cleanly.',
    learningGoal: 'Translate graphical storage bars into instant, scriptable disk checks.',
    difficulty: 'Beginner',
    riskHint: 'safe',
    parameters: [
      {
        id: 'drive',
        label: 'Drive / Mount',
        type: 'select',
        description: 'Which drive to inspect.',
        defaultValue: 'C',
        options: [
          { label: 'System Drive (C:)', value: 'C' },
          { label: 'All Drives', value: 'ALL' },
        ],
      },
    ],
    challenge: {
      prompt: 'Enter the disk space command for this shell:',
      blankTarget: { powershell: 'Get-PSDrive', bash: 'df' },
      hint: 'PowerShell uses PSDrive; Bash uses df (disk free).',
      explanation: 'Monitoring free disk space prevents failed updates, broken databases, and slow Windows boots.',
    },
    buildCommand: (shell, v) => {
      const drive = String(v.drive || 'C');
      if (shell === 'powershell') {
        return drive === 'ALL'
          ? 'Get-PSDrive -PSProvider FileSystem | Format-Table -AutoSize'
          : `Get-PSDrive -Name ${drive} | Format-Table -AutoSize`;
      }
      return drive === 'ALL' ? 'df -h' : 'df -h /mnt/c';
    },
  },
];
