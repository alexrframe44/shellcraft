import { describe, expect, it } from 'vitest';
import { assessCommandRisk } from '../engine/safety';

describe('safety risk classifier', () => {
  it('classifies read-only commands as safe', () => {
    expect(assessCommandRisk('Get-ChildItem -Path C:\\Users\\Alex').level).toBe('safe');
    expect(assessCommandRisk('git status -sb').level).toBe('safe');
    expect(assessCommandRisk('ss -tulpn').level).toBe('safe');
  });

  it('classifies file moves and git commits as modify', () => {
    expect(assessCommandRisk("Move-Item -Path 'a.jpg' -Destination 'b'").level).toBe('modify');
    expect(assessCommandRisk("git commit -m 'init'").level).toBe('modify');
  });

  it('downgrades dry-run previews with -WhatIf or --dry-run to safe', () => {
    expect(assessCommandRisk("Move-Item -Path 'a.jpg' -Destination 'b' -WhatIf").level).toBe('safe');
    expect(assessCommandRisk('rsync -avh --dry-run src/ dst/').level).toBe('safe');
  });

  it('flags destructive commands clearly', () => {
    expect(assessCommandRisk('rm -rf /tmp/foo').level).toBe('destructive');
    expect(assessCommandRisk('Remove-Item -Path C:\\temp -Recurse -Force').level).toBe('destructive');
    expect(assessCommandRisk('git reset --hard HEAD~1').level).toBe('destructive');
  });
});
