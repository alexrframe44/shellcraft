mod safety;
mod shell;

use shell::PtyState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(PtyState::default())
        .invoke_handler(tauri::generate_handler![
            shell::execute_command,
            shell::list_dir,
            shell::pty_write,
            shell::pty_resize,
        ])
        .run(tauri::generate_context!())
        .expect("error while running ShellCraft desktop application");
}
