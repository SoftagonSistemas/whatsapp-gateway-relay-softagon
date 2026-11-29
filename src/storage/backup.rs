//! Online, WAL-safe SQLite backups of every database Relay owns.
//!
//! `softagon-relay backup [dir]` writes a consistent snapshot (via `VACUUM INTO`) of:
//! - `relay.db` (sessions, messages, webhooks, contacts, MCP audit log), and
//! - `whatsapp-sessions.db` (WhatsApp Web encryption keys; losing it forces a QR re-pair).

use std::path::{Path, PathBuf};
use std::time::Duration;

use anyhow::{Context, Result, bail};
use sqlx::SqlitePool;
use sqlx::sqlite::{SqliteConnectOptions, SqlitePoolOptions};

pub const RELAY_BACKUP_FILE: &str = "relay.db";
pub const WHATSAPP_BACKUP_FILE: &str = "whatsapp-sessions.db";

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BackupReport {
    pub relay: PathBuf,
    /// `None` when `whatsapp-sessions.db` does not exist yet (no session was ever paired).
    pub whatsapp: Option<PathBuf>,
}

/// Snapshot one database into `dest` with `VACUUM INTO` (replacing any previous file).
pub async fn vacuum_into(pool: &SqlitePool, dest: &Path) -> Result<()> {
    if dest.exists() {
        std::fs::remove_file(dest)
            .with_context(|| format!("cannot replace existing backup file {}", dest.display()))?;
    }
    sqlx::query("VACUUM INTO ?1")
        .bind(dest.to_string_lossy().to_string())
        .execute(pool)
        .await
        .with_context(|| format!("VACUUM INTO {} failed", dest.display()))?;
    restrict_permissions(dest, 0o600)?;
    Ok(())
}

/// Back up `relay.db` (through `relay_pool`) and, when present, the WhatsApp session database
/// into `dest_dir`, creating the directory if needed.
pub async fn backup_databases(
    relay_pool: &SqlitePool,
    whatsapp_db_path: &Path,
    dest_dir: &Path,
) -> Result<BackupReport> {
    if dest_dir.is_file() {
        bail!(
            "backup destination {} is a file; `backup` now expects a directory (it writes {RELAY_BACKUP_FILE} and {WHATSAPP_BACKUP_FILE})",
            dest_dir.display()
        );
    }
    if !dest_dir.exists() && dest_dir.extension().is_some_and(|ext| ext == "db") {
        bail!(
            "backup destination {} looks like a database file; `backup` now expects a directory (it writes {RELAY_BACKUP_FILE} and {WHATSAPP_BACKUP_FILE})",
            dest_dir.display()
        );
    }
    std::fs::create_dir_all(dest_dir)
        .with_context(|| format!("cannot create backup directory {}", dest_dir.display()))?;
    restrict_permissions(dest_dir, 0o700)?;

    let relay = dest_dir.join(RELAY_BACKUP_FILE);
    vacuum_into(relay_pool, &relay).await?;

    let whatsapp = if whatsapp_db_path.exists() {
        let options = SqliteConnectOptions::new()
            .filename(whatsapp_db_path)
            .create_if_missing(false)
            .busy_timeout(Duration::from_secs(15));
        let wa_pool = SqlitePoolOptions::new()
            .max_connections(1)
            .connect_with(options)
            .await
            .with_context(|| format!("cannot open {}", whatsapp_db_path.display()))?;
        let dest = dest_dir.join(WHATSAPP_BACKUP_FILE);
        let result = vacuum_into(&wa_pool, &dest).await;
        wa_pool.close().await;
        result?;
        Some(dest)
    } else {
        None
    };

    Ok(BackupReport { relay, whatsapp })
}

#[cfg(unix)]
fn restrict_permissions(path: &Path, mode: u32) -> Result<()> {
    use std::os::unix::fs::PermissionsExt;
    std::fs::set_permissions(path, std::fs::Permissions::from_mode(mode))
        .with_context(|| format!("cannot set permissions on {}", path.display()))
}

#[cfg(not(unix))]
fn restrict_permissions(_path: &Path, _mode: u32) -> Result<()> {
    Ok(())
}
