use portable_pty::{native_pty_system, CommandBuilder, MasterPty, PtySize};
use serde::Serialize;
use std::io::{Read, Write};
use std::process::Command;
use std::sync::Mutex;
use std::time::{Instant, SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter, State};

use crate::safety::is_blocked_catastrophic;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExecutionResult {
    pub command: String,
    pub shell: String,
    pub exit_code: i32,
    pub stdout: String,
    pub stderr: String,
    pub duration_ms: u128,
    pub cwd: String,
    pub timestamp: u128,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FileNode {
    pub path: String,
    pub name: String,
    pub r#type: String,
    pub size_bytes: Option<u64>,
}

pub struct PtyState {
    master: Mutex<Option<Box<dyn MasterPty + Send>>>,
    writer: Mutex<Option<Box<dyn Write + Send>>>,
    active_shell: Mutex<Option<String>>,
}

impl Default for PtyState {
    fn default() -> Self {
        Self {
            master: Mutex::new(None),
            writer: Mutex::new(None),
            active_shell: Mutex::new(None),
        }
    }
}

fn resolve_shell_binary(shell: &str) -> (String, Vec<String>) {
    if shell == "powershell" {
        #[cfg(target_os = "windows")]
        {
            // Prefer PowerShell 7 (pwsh.exe), fall back to built-in Windows PowerShell
            if Command::new("pwsh.exe").arg("-Version").output().is_ok() {
                return ("pwsh.exe".into(), vec!["-NoLogo".into()]);
            }
            return ("powershell.exe".into(), vec!["-NoLogo".into()]);
        }
        #[cfg(not(target_os = "windows"))]
        {
            return ("pwsh".into(), vec!["-NoLogo".into()]);
        }
    }

    #[cfg(target_os = "windows")]
    {
        ("wsl.exe".into(), vec!["bash".into()])
    }
    #[cfg(not(target_os = "windows"))]
    {
        ("bash".into(), vec![])
    }
}

fn ensure_pty(app: &AppHandle, state: &PtyState, shell: &str) -> Result<(), String> {
    let mut current_shell = state.active_shell.lock().map_err(|e| e.to_string())?;
    if current_shell.as_deref() == Some(shell) {
        return Ok(());
    }

    let pty_system = native_pty_system();
    let pair = pty_system
        .openpty(PtySize {
            rows: 24,
            cols: 80,
            pixel_width: 0,
            pixel_height: 0,
        })
        .map_err(|e| format!("Failed to open PTY: {e}"))?;

    let (bin, args) = resolve_shell_binary(shell);
    let mut cmd = CommandBuilder::new(&bin);
    for arg in args {
        cmd.arg(arg);
    }

    pair.slave
        .spawn_command(cmd)
        .map_err(|e| format!("Failed to spawn {bin}: {e}"))?;

    let mut reader = pair
        .master
        .try_clone_reader()
        .map_err(|e| format!("Failed to clone PTY reader: {e}"))?;
    let writer = pair
        .master
        .take_writer()
        .map_err(|e| format!("Failed to open PTY writer: {e}"))?;

    let app_handle = app.clone();
    std::thread::spawn(move || {
        let mut buf = [0u8; 4096];
        while let Ok(n) = reader.read(&mut buf) {
            if n == 0 {
                break;
            }
            let chunk = String::from_utf8_lossy(&buf[..n]).to_string();
            let _ = app_handle.emit("pty-data", chunk);
        }
    });

    *state.master.lock().map_err(|e| e.to_string())? = Some(pair.master);
    *state.writer.lock().map_err(|e| e.to_string())? = Some(writer);
    *current_shell = Some(shell.to_string());
    Ok(())
}

#[tauri::command]
pub fn pty_write(app: AppHandle, state: State<'_, PtyState>, data: String, shell: String) -> Result<(), String> {
    ensure_pty(&app, &state, &shell)?;
    let mut writer_guard = state.writer.lock().map_err(|e| e.to_string())?;
    if let Some(writer) = writer_guard.as_mut() {
        writer
            .write_all(data.as_bytes())
            .map_err(|e| format!("PTY write failed: {e}"))?;
        writer.flush().map_err(|e| format!("PTY flush failed: {e}"))?;
    }
    Ok(())
}

#[tauri::command]
pub fn pty_resize(state: State<'_, PtyState>, cols: u16, rows: u16) -> Result<(), String> {
    let master_guard = state.master.lock().map_err(|e| e.to_string())?;
    if let Some(master) = master_guard.as_ref() {
        master
            .resize(PtySize {
                rows,
                cols,
                pixel_width: 0,
                pixel_height: 0,
            })
            .map_err(|e| format!("PTY resize failed: {e}"))?;
    }
    Ok(())
}

#[tauri::command]
pub fn execute_command(command: String, shell: String) -> Result<ExecutionResult, String> {
    if let Some(reason) = is_blocked_catastrophic(&command) {
        return Err(reason.to_string());
    }

    let start = Instant::now();
    let (bin, _) = resolve_shell_binary(&shell);

    let output = if shell == "powershell" {
        Command::new(&bin)
            .args(["-NoProfile", "-NonInteractive", "-Command", &command])
            .output()
    } else {
        #[cfg(target_os = "windows")]
        {
            Command::new(&bin)
                .args(["bash", "-lc", &command])
                .output()
        }
        #[cfg(not(target_os = "windows"))]
        {
            Command::new(&bin)
                .args(["-lc", &command])
                .output()
        }
    }
    .map_err(|e| format!("Failed to execute via {bin}: {e}"))?;

    let cwd = std::env::current_dir()
        .map(|p| p.to_string_lossy().to_string())
        .unwrap_or_else(|_| ".".into());

    let timestamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);

    Ok(ExecutionResult {
        command,
        shell,
        exit_code: output.status.code().unwrap_or(-1),
        stdout: String::from_utf8_lossy(&output.stdout).trim_end().to_string(),
        stderr: String::from_utf8_lossy(&output.stderr).trim_end().to_string(),
        duration_ms: start.elapsed().as_millis(),
        cwd,
        timestamp,
    })
}

#[tauri::command]
pub fn list_dir(path: String) -> Result<Vec<FileNode>, String> {
    let entries = std::fs::read_dir(&path).map_err(|e| format!("Unable to read {path}: {e}"))?;
    let mut nodes = Vec::new();
    for entry in entries.flatten() {
        let meta = entry.metadata().ok();
        let is_dir = meta.as_ref().map(|m| m.is_dir()).unwrap_or(false);
        nodes.push(FileNode {
            path: entry.path().to_string_lossy().to_string(),
            name: entry.file_name().to_string_lossy().to_string(),
            r#type: if is_dir { "dir".into() } else { "file".into() },
            size_bytes: meta.and_then(|m| if is_dir { None } else { Some(m.len()) }),
        });
    }
    Ok(nodes)
}
