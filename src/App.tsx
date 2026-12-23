import { BookOpen, SlidersHorizontal, Terminal } from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { createShellAdapter } from './adapters';
import { CommandAnatomy } from './components/CommandAnatomy';
import { Header } from './components/Header';
import { HistoryDrawer } from './components/HistoryDrawer';
import { TaskBuilder } from './components/TaskBuilder';
import { TaskSidebar } from './components/TaskSidebar';
import { TerminalPanel, type TerminalPanelHandle } from './components/TerminalPanel';
import { TASK_CURRICULUM } from './curriculum/tasks';
import { getDefaultParamValues } from './engine/commandBuilder';
import { assessCommandRisk } from './engine/safety';
import type {
  DryRunResult,
  ExecutionResult,
  HistoryEntry,
  LearningMode,
  ShellKind,
  TaskDefinition,
} from './types/shell';

type MobileTab = 'tasks' | 'build' | 'execute';

export function App() {
  const adapter = useMemo(() => createShellAdapter(), []);
  const meta = useMemo(() => adapter.getMeta(), [adapter]);
  const terminalRef = useRef<TerminalPanelHandle | null>(null);

  const [shell, setShell] = useState<ShellKind>('powershell');
  const [mode, setMode] = useState<LearningMode>('guided');
  const [mobileTab, setMobileTab] = useState<MobileTab>('build');
  const [selectedTask, setSelectedTask] = useState<TaskDefinition>(TASK_CURRICULUM[0]);
  const [paramValues, setParamValues] = useState<Record<string, string | boolean | number>>(() =>
    getDefaultParamValues(TASK_CURRICULUM[0]),
  );
  const [inspectedFreeCommand, setInspectedFreeCommand] = useState<string>('');
  const [dryRun, setDryRun] = useState<DryRunResult | null>(null);
  const [lastResult, setLastResult] = useState<ExecutionResult | null>(null);
  const [running, setRunning] = useState(false);
  const [completedIds, setCompletedIds] = useState<Set<string>>(() => new Set());
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);

  const builtCommand = useMemo(
    () => selectedTask.buildCommand(shell, paramValues),
    [selectedTask, shell, paramValues],
  );

  const activeCommand =
    mode === 'free' && inspectedFreeCommand.trim().length > 0
      ? inspectedFreeCommand
      : builtCommand;

  const risk = useMemo(
    () => assessCommandRisk(activeCommand, selectedTask.undoHint),
    [activeCommand, selectedTask.undoHint],
  );

  const handleSelectTask = (task: TaskDefinition) => {
    setSelectedTask(task);
    setParamValues(getDefaultParamValues(task));
    setDryRun(null);
    setInspectedFreeCommand('');
    if (mode === 'free') setMode('guided');
    setMobileTab('build');
  };

  const handleParamChange = (id: string, value: string | boolean | number) => {
    setParamValues((prev) => ({ ...prev, [id]: value }));
    setDryRun(null);
  };

  const recordHistory = (res: ExecutionResult, taskTitle?: string, isDryRun?: boolean) => {
    const entry: HistoryEntry = {
      id: `${res.timestamp}-${Math.random().toString(36).slice(2, 6)}`,
      command: res.command,
      shell: res.shell,
      taskTitle,
      risk: assessCommandRisk(res.command).level,
      exitCode: res.exitCode,
      durationMs: res.durationMs,
      timestamp: res.timestamp,
      isDryRun,
    };
    setHistory((prev) => [entry, ...prev].slice(0, 50));
  };

  const handlePreview = async () => {
    setRunning(true);
    try {
      const result = await adapter.preview(selectedTask, shell, paramValues);
      setDryRun(result);
      terminalRef.current?.writeCommandOutput({
        command: result.command,
        shell,
        exitCode: 0,
        stdout: result.output,
        stderr: '',
        durationMs: 18,
        cwd: adapter.getCwd(shell),
        timestamp: Date.now(),
      });
      recordHistory(
        {
          command: result.command,
          shell,
          exitCode: 0,
          stdout: result.output,
          stderr: '',
          durationMs: 18,
          cwd: adapter.getCwd(shell),
          timestamp: Date.now(),
        },
        selectedTask.title,
        true,
      );
    } finally {
      setRunning(false);
    }
  };

  const executeAndLog = async (cmd: string, targetShell: ShellKind, taskTitle?: string, taskId?: string) => {
    setRunning(true);
    try {
      const res = await adapter.execute(cmd, targetShell, selectedTask);
      setLastResult(res);
      terminalRef.current?.writeCommandOutput(res);
      recordHistory(res, taskTitle, false);
      if (res.exitCode === 0 && taskId) {
        setCompletedIds((prev) => new Set(prev).add(taskId));
      }
      setMobileTab('execute');
    } finally {
      setRunning(false);
    }
  };

  const handleRun = () => {
    void executeAndLog(activeCommand, shell, selectedTask.title, selectedTask.id);
  };

  const handleUserTerminalCommand = useCallback((cmd: string) => {
    setInspectedFreeCommand(cmd);
  }, []);

  const handleResetSandbox = async () => {
    await adapter.resetEnvironment();
    setDryRun(null);
    setCompletedIds(new Set());
    terminalRef.current?.writeBanner('Sandbox reset to initial Windows PC state (C:\\Users\\Alex).');
  };

  return (
    <div className="app-shell">
      <Header
        meta={meta}
        shell={shell}
        onShellChange={(next) => {
          setShell(next);
          setDryRun(null);
        }}
        mode={mode}
        onModeChange={setMode}
        historyCount={history.length}
        onOpenHistory={() => setHistoryOpen(true)}
        onResetSandbox={meta.kind === 'mock' ? handleResetSandbox : undefined}
      />

      {/* Mobile bottom/top switcher for Android phones & narrow tablets */}
      <nav className="mobile-nav" aria-label="Workspace sections">
        <button
          type="button"
          className={`mobile-tab ${mobileTab === 'tasks' ? 'is-active' : ''}`}
          onClick={() => setMobileTab('tasks')}
        >
          <BookOpen size={15} /> Tasks
        </button>
        <button
          type="button"
          className={`mobile-tab ${mobileTab === 'build' ? 'is-active' : ''}`}
          onClick={() => setMobileTab('build')}
        >
          <SlidersHorizontal size={15} /> Build
        </button>
        <button
          type="button"
          className={`mobile-tab ${mobileTab === 'execute' ? 'is-active' : ''}`}
          onClick={() => setMobileTab('execute')}
        >
          <Terminal size={15} /> Execute
        </button>
      </nav>

      <div className="workbench" data-mobile-tab={mobileTab}>
        <TaskSidebar
          tasks={TASK_CURRICULUM}
          selectedId={selectedTask.id}
          completedIds={completedIds}
          onSelect={handleSelectTask}
        />

        <TaskBuilder
          task={selectedTask}
          shell={shell}
          mode={mode}
          onModeChange={setMode}
          values={paramValues}
          onParamChange={handleParamChange}
          command={activeCommand}
          risk={risk}
          dryRun={dryRun}
          running={running}
          onPreview={handlePreview}
          onRun={handleRun}
          onQuickPrompt={(cmd) => {
            setInspectedFreeCommand(cmd);
            void executeAndLog(cmd, shell, 'Free Terminal');
          }}
        />

        <div className="execution-pane">
          <CommandAnatomy command={activeCommand} shell={shell} />
          <TerminalPanel
            ref={terminalRef}
            adapter={adapter}
            shell={shell}
            lastResult={lastResult}
            onUserCommand={handleUserTerminalCommand}
          />
        </div>
      </div>

      <HistoryDrawer
        open={historyOpen}
        entries={history}
        onClose={() => setHistoryOpen(false)}
        onInspect={(entry) => {
          setShell(entry.shell);
          setMode('free');
          setInspectedFreeCommand(entry.command);
          setMobileTab('execute');
        }}
        onRerun={(entry) => {
          setShell(entry.shell);
          void executeAndLog(entry.command, entry.shell, entry.taskTitle);
        }}
      />
    </div>
  );
}

export default App;
