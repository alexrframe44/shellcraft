/// Rust-side defense-in-depth safety check preventing catastrophic
/// commands from running blindly via non-interactive IPC execution.
pub fn is_blocked_catastrophic(command: &str) -> Option<&'static str> {
    let lower = command.to_lowercase();

    let blocked_patterns: &[(&str, &str)] = &[
        ("rm -rf / ", "Refusing to run recursive root deletion."),
        ("rm -rf /*", "Refusing to run recursive root deletion."),
        ("format-volume", "Disk formatting is blocked inside guided IPC execution."),
        ("diskpart", "Low-level disk partitioning is blocked inside guided IPC execution."),
        (":(){ :|:& };:", "Fork bomb detected and blocked."),
    ];

    for (pattern, reason) in blocked_patterns {
        if lower.contains(pattern) {
            return Some(reason);
        }
    }

    None
}

#[cfg(test)]
mod tests {
    use super::is_blocked_catastrophic;

    #[test]
    fn allows_safe_commands() {
        assert!(is_blocked_catastrophic("Get-ChildItem -Path C:\\Users").is_none());
        assert!(is_blocked_catastrophic("git status -sb").is_none());
    }

    #[test]
    fn blocks_catastrophic_commands() {
        assert!(is_blocked_catastrophic("Format-Volume -DriveLetter D").is_some());
        assert!(is_blocked_catastrophic("rm -rf /*").is_some());
    }
}
