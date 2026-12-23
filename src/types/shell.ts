export type ShellKind = 'powershell' | 'bash';

export type LearningMode = 'guided' | 'fill-in' | 'free';

export type RiskLevel = 'safe' | 'modify' | 'destructive';

export type DomainId = 'files' | 'git' | 'automation' | 'server';

export type TokenRole =
  | 'program'
  | 'subcommand'
  | 'flag'
  | 'value'
  | 'path'
  | 'pipe'
  | 'operator'
  | 'variable'
  | 'string'
  | 'comment';

export interface AnatomyToken {
  text: string;
  role: TokenRole;
  summary: string;
  detail: string;
  equivalent?: {
    powershell?: string;
    bash?: string;
  };
}

export interface RiskAssessment {
  level: RiskLevel;
  label: string;
  reason: string;
  warnings: string[];
  supportsDryRun: boolean;
  undoHint?: string;
}

export interface DiffChange {
  action: 'create' | 'move' | 'rename' | 'delete' | 'modify' | 'schedule' | 'inspect';
  source: string;
  target?: string;
  note?: string;
}

export interface DryRunResult {
  command: string;
  summary: string;
  changes: DiffChange[];
  output: string;
}

export interface ExecutionResult {
  command: string;
  shell: ShellKind;
  exitCode: number;
  stdout: string;
  stderr: string;
  durationMs: number;
  cwd: string;
  timestamp: number;
}

export interface TaskParamOption {
  label: string;
  value: string;
}

export interface TaskParameter {
  id: string;
  label: string;
  type: 'text' | 'path' | 'select' | 'toggle' | 'number';
  description: string;
  defaultValue: string | boolean | number;
  placeholder?: string;
  options?: TaskParamOption[];
  min?: number;
  max?: number;
  /** Used in Fill-in-the-Blank mode to blank out a meaningful learning token */
  challengeHint?: string;
}

export interface FillInChallenge {
  prompt: string;
  blankTarget: {
    powershell: string;
    bash: string;
  };
  hint: string;
  explanation: string;
}

export interface TaskDefinition {
  id: string;
  domain: DomainId;
  title: string;
  shortDescription: string;
  learningGoal: string;
  difficulty: 'Beginner' | 'Intermediate';
  parameters: TaskParameter[];
  riskHint: RiskLevel;
  undoHint?: string;
  challenge: FillInChallenge;
  buildCommand: (shell: ShellKind, values: Record<string, string | boolean | number>) => string;
  buildDryRunCommand?: (shell: ShellKind, values: Record<string, string | boolean | number>) => string;
}

export interface FileNode {
  path: string;
  name: string;
  type: 'file' | 'dir';
  sizeBytes?: number;
  modified?: string;
  content?: string;
}

export interface HistoryEntry {
  id: string;
  command: string;
  shell: ShellKind;
  taskTitle?: string;
  risk: RiskLevel;
  exitCode: number;
  durationMs: number;
  timestamp: number;
  isDryRun?: boolean;
}

export interface AdapterMeta {
  kind: 'mock' | 'tauri';
  label: string;
  description: string;
  availableShells: ShellKind[];
  osLabel: string;
}

export type UnsubscribeFn = () => void;
