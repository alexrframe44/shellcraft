# ShellCraft

A **Windows-first guided terminal workbench** that lets beginners execute real PowerShell and WSL2 Bash tasks through a visual GUI while inspecting and learning every command, flag, and pipe side-by-side.

Designed so you can **develop and test the full UX from Android or any browser** first, then compile and verify real Windows `.exe` / `.msi` installers automatically in **GitHub Actions (`windows-latest`)**—no local Windows PC required.

**Live Android / Browser Sandbox:** https://alexrframe44.github.io/shellcraft/

## Architecture

- **`src/adapters/ShellAdapter.ts`** — Decoupled execution interface:
  - **`MockShellAdapter`** (browser / Android sandbox): simulates `C:\Users\Alex`, photos, documents, Git repo state, services, open ports, scheduled tasks, dry-run diffs, and safe snapshot reset.
  - **`TauriShellAdapter`** (Windows desktop): invokes Rust commands inside `src-tauri/` using `portable-pty` for real PowerShell (`pwsh.exe` / `powershell.exe`) and WSL2 Bash sessions.
- **`src/engine/`** — Shell-safe quoting (`commandBuilder.ts`), deterministic command tokenizer + anatomy explainer (`tokenizer.ts`), and risk classifier (`safety.ts`).
- **`src/curriculum/tasks.ts`** — 12 hands-on tasks spanning **Files & Photos**, **Git & Coding**, **Automation**, and **Server & Admin**.
- **`src-tauri/`** — Tauri v2 desktop wrapper with Rust defense-in-depth safety guard (`safety.rs`) and `portable-pty` manager (`shell.rs`).
- **`.github/workflows/`**
  - `ci.yml` — Runs TypeScript checks, Vitest unit tests, Vite build, and real **Windows PowerShell smoke tests** (`scripts/test-powershell.ps1`) on `windows-latest`.
  - `build-windows.yml` — Builds real Windows `.exe` (NSIS) and `.msi` installers on `windows-latest` and uploads them as downloadable artifacts.

## Developing & Testing Without a Windows PC

1. **Preview the UI on Android or any browser**
   ```bash
   npm install
   npm run dev
   ```
   On screens narrower than `1024px`, the layout automatically switches to **Tasks / Build / Execute** tabs with touch-friendly controls.

2. **Run unit tests**
   ```bash
   npx vitest run
   ```

3. **Build real Windows installers in GitHub Actions**
   - Push this repo to GitHub.
   - `CI` runs automatically on every push to `main` (including real Windows PowerShell tests).
   - Run **Build Windows Installer** manually from the **Actions** tab (or push a `v*` tag like `v0.1.0`) to download the compiled `.exe` / `.msi` installer.

## App Icons

Generated desktop and web icons live in `src-tauri/icons/` (`icon.ico`, `icon.png`, `128x128@2x.png`, `128x128.png`, `32x32.png`) and `public/` (`icon.png`, `favicon.png`).
