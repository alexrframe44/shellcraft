import { describe, expect, it } from 'vitest';
import { analyzeCommand, splitCommandTokens } from '../engine/tokenizer';

describe('tokenizer & command anatomy', () => {
  it('respects quotes, script blocks, and pipes in PowerShell commands', () => {
    const cmd = "Get-ChildItem -Path 'C:\\Users\\My Name' -Filter '*.jpg' | Move-Item -Destination 'C:\\Sorted'";
    const tokens = splitCommandTokens(cmd);
    expect(tokens).toContain('Get-ChildItem');
    expect(tokens).toContain("'C:\\Users\\My Name'");
    expect(tokens).toContain('|');
    expect(tokens).toContain('Move-Item');
  });

  it('annotates PowerShell program, flag, path, and pipe roles with Bash equivalents', () => {
    const tokens = analyzeCommand("Get-ChildItem -Path 'C:\\Users\\Alex' | Sort-Object -Descending", 'powershell');
    expect(tokens[0].role).toBe('program');
    expect(tokens[0].equivalent?.bash).toBeDefined();
    expect(tokens.find((t) => t.text === '-Path')?.role).toBe('flag');
    expect(tokens.find((t) => t.text === '|')?.role).toBe('pipe');
    expect(tokens.find((t) => t.text === "'C:\\Users\\Alex'")?.role).toBe('path');
  });

  it('recognizes Git subcommands in Bash', () => {
    const tokens = analyzeCommand('git switch -c feature/demo', 'bash');
    expect(tokens[0].role).toBe('program');
    expect(tokens[1].role).toBe('subcommand');
    expect(tokens[2].role).toBe('flag');
  });
});
