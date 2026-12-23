import { describe, expect, it } from 'vitest';
import { TASK_CURRICULUM } from '../curriculum/tasks';
import {
  buildChallengeTemplate,
  formatPathForShell,
  getDefaultParamValues,
  quoteArg,
  toBashPath,
} from '../engine/commandBuilder';

describe('commandBuilder', () => {
  it('quotes Windows paths containing spaces safely for PowerShell and Bash', () => {
    expect(quoteArg('C:\\Users\\My Name\\Photos', 'powershell')).toBe("'C:\\Users\\My Name\\Photos'");
    expect(quoteArg("Bob's Folder", 'powershell')).toBe("'Bob''s Folder'");
    expect(quoteArg("Bob's Folder", 'bash')).toBe("'Bob'\\''s Folder'");
  });

  it('converts Windows drive paths to WSL2 Bash mount paths', () => {
    expect(toBashPath('C:\\Users\\Alex\\Pictures')).toBe('/mnt/c/Users/Alex/Pictures');
    expect(formatPathForShell('/mnt/c/Users/Alex', 'powershell')).toBe('C:\\Users\\Alex');
  });

  it('generates valid commands and challenge templates for every curriculum task', () => {
    for (const task of TASK_CURRICULUM) {
      const defaults = getDefaultParamValues(task);
      const psCmd = task.buildCommand('powershell', defaults);
      const bashCmd = task.buildCommand('bash', defaults);

      expect(psCmd.length).toBeGreaterThan(3);
      expect(bashCmd.length).toBeGreaterThan(3);

      const psChallenge = buildChallengeTemplate(psCmd, task, 'powershell');
      const bashChallenge = buildChallengeTemplate(bashCmd, task, 'bash');
      expect(psChallenge, `Missing PS challenge blank in ${task.id}: ${psCmd}`).not.toBeNull();
      expect(bashChallenge, `Missing Bash challenge blank in ${task.id}: ${bashCmd}`).not.toBeNull();
    }
  });
});
