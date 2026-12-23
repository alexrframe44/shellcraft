import { describe, expect, it } from 'vitest';
import { MockShellAdapter } from '../adapters/MockShellAdapter';
import { TASK_CURRICULUM } from '../curriculum/tasks';
import { getDefaultParamValues } from '../engine/commandBuilder';

describe('MockShellAdapter', () => {
  it('generates dry-run diff previews without mutating sandbox files', async () => {
    const adapter = new MockShellAdapter();
    const task = TASK_CURRICULUM.find((t) => t.id === 'files-organize-photos')!;
    const values = getDefaultParamValues(task);

    const before = await adapter.listDir('C:\\Users\\Alex\\Pictures\\Inbox');
    const preview = await adapter.preview(task, 'powershell', values);
    const after = await adapter.listDir('C:\\Users\\Alex\\Pictures\\Inbox');

    expect(preview.changes.length).toBeGreaterThan(0);
    expect(preview.output).toContain('What if:');
    expect(after.length).toBe(before.length);
  });

  it('executes moves and resets cleanly back to initial state', async () => {
    const adapter = new MockShellAdapter();
    const task = TASK_CURRICULUM.find((t) => t.id === 'files-organize-photos')!;
    const cmd = task.buildCommand('powershell', getDefaultParamValues(task));

    const res = await adapter.execute(cmd, 'powershell');
    expect(res.exitCode).toBe(0);
    expect(res.stdout).toContain('Moved');

    await adapter.resetEnvironment();
    const inbox = await adapter.listDir('C:\\Users\\Alex\\Pictures\\Inbox');
    expect(inbox.some((f) => f.name === 'IMG_2041.jpg')).toBe(true);
  });
});
