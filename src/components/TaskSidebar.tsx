import { CheckCircle2, FolderOpen, GitBranch, Server, Zap } from 'lucide-react';
import { DOMAINS } from '../curriculum/tasks';
import type { DomainId, TaskDefinition } from '../types/shell';

interface TaskSidebarProps {
  tasks: TaskDefinition[];
  selectedId: string;
  completedIds: Set<string>;
  onSelect: (task: TaskDefinition) => void;
}

const DOMAIN_ICONS: Record<DomainId, typeof FolderOpen> = {
  files: FolderOpen,
  git: GitBranch,
  automation: Zap,
  server: Server,
};

export function TaskSidebar({ tasks, selectedId, completedIds, onSelect }: TaskSidebarProps) {
  return (
    <aside className="sidebar" aria-label="Task curriculum">
      {DOMAINS.map((domain) => {
        const Icon = DOMAIN_ICONS[domain.id];
        const domainTasks = tasks.filter((t) => t.domain === domain.id);
        return (
          <div className="domain-group" key={domain.id}>
            <div className="domain-heading">
              <Icon size={13} />
              <span>{domain.label}</span>
            </div>
            {domainTasks.map((task) => {
              const selected = task.id === selectedId;
              const done = completedIds.has(task.id);
              return (
                <button
                  key={task.id}
                  id={`task-btn-${task.id}`}
                  type="button"
                  className={`task-item ${selected ? 'is-selected' : ''}`}
                  onClick={() => onSelect(task)}
                >
                  <span className={`risk-dot ${task.riskHint}`} aria-hidden="true" />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="task-item-title">{task.title}</div>
                    <div className="task-item-meta">
                      <span>{task.difficulty}</span>
                      <span>·</span>
                      <span>{task.riskHint === 'safe' ? 'Read-only' : 'Modifies'}</span>
                    </div>
                  </div>
                  {done && <CheckCircle2 size={14} className="done-check" aria-label="Completed" />}
                </button>
              );
            })}
          </div>
        );
      })}
    </aside>
  );
}
