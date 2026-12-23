import { MockShellAdapter } from './MockShellAdapter';
import type { ShellAdapter } from './ShellAdapter';
import { isTauriRuntime, TauriShellAdapter } from './TauriShellAdapter';

export function createShellAdapter(): ShellAdapter {
  if (isTauriRuntime()) {
    return new TauriShellAdapter();
  }
  return new MockShellAdapter();
}

export type { ShellAdapter };
export { MockShellAdapter, TauriShellAdapter, isTauriRuntime };
