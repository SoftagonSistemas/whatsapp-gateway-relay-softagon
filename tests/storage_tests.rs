use std::time::Duration;

use bytes::Bytes;
use tempfile::TempDir;

use softagon_relay::config::{
    AppConfig, JournalMode, MediaBackendConfig, MediaConfig, SqliteConfig,
};
use softagon_relay::storage::database::Database;
use softagon_relay::storage::media::{
    MediaStorage, ObjectStoreMediaStorage, build_media_object_key,
};

#[tokio::test]
async fn sqlite_wal_migrations_and_job_recovery() {
    let dir = TempDir::new().unwrap();
    let cfg = SqliteConfig {
        relay_database_path: dir.path().join("relay.db"),
        whatsapp_database_path: dir.path().join("wa.db"),
        busy_timeout_ms: 5000,
        journal_mode: JournalMode::Wal,
    };

    let db = Database::connect(&cfg).await.unwrap();
    db.health_check().await.unwrap();

    let (mode,): (String,) = sqlx::query_as("PRAGMA journal_mode;")
        .fetch_one(db.pool())
        .await
        .unwrap();
    assert_eq!(mode.to_ascii_lowercase(), "wal");

    let sess = db
        .create_session("sess_1", "main", "connected", Some("pt"))
        .await
        .unwrap();
    assert_eq!(sess.name, "main");
}

#[tokio::test]
async fn local_media_storage_put_get_delete_and_checksum() {
    let dir = TempDir::new().unwrap();
    let cfg = MediaConfig {
        backend: MediaBackendConfig::Local {
            path: dir.path().join("media"),
        },
    };
    let storage = ObjectStoreMediaStorage::from_config(&cfg).unwrap();
    assert_eq!(storage.backend_name(), "local");

    let key = build_media_object_key("sess_1", "med_1", Some("ogg"));
    let payload = Bytes::from_static(b"hello-media-bytes");
    let meta = storage.put(&key, payload.clone()).await.unwrap();
    assert_eq!(meta.size_bytes, payload.len() as i64);
    assert_eq!(meta.sha256.len(), 64);

    let fetched = storage.get(&meta.object_key).await.unwrap();
    assert_eq!(fetched, payload);

    assert!(
        storage
            .presigned_get_url(&meta.object_key, Duration::from_secs(60))
            .await
            .unwrap()
            .is_none()
    );

    storage.delete(&meta.object_key).await.unwrap();
    assert!(storage.get(&meta.object_key).await.is_err());
}

#[test]
fn config_rejects_placeholder_api_key_and_invalid_s3() {
    let err = AppConfig::from_lookup(|k| match k {
        "RELAY_API_KEY" => Some("change-this-before-starting".to_string()),
        _ => None,
    });
    assert!(err.is_err());

    let err_readme_placeholder = AppConfig::from_lookup(|k| match k {
        "RELAY_API_KEY" => Some("change-me-to-a-strong-secret".to_string()),
        _ => None,
    });
    assert!(err_readme_placeholder.is_err());

    let err_short = AppConfig::from_lookup(|k| match k {
        "RELAY_API_KEY" => Some("short-key".to_string()),
        _ => None,
    });
    assert!(err_short.is_err());

    let err_unexpanded_var = AppConfig::from_lookup(|k| match k {
        "RELAY_API_KEY" => Some("${RELAY_API_KEY}".to_string()),
        _ => None,
    });
    assert!(err_unexpanded_var.is_err());

    let err_angle_placeholder = AppConfig::from_lookup(|k| match k {
        "RELAY_API_KEY" => Some("<paste-your-generated-key>".to_string()),
        _ => None,
    });
    assert!(err_angle_placeholder.is_err());

    let err_s3 = AppConfig::from_lookup(|k| match k {
        "RELAY_API_KEY" => Some("strong-secret-key".to_string()),
        "MEDIA_STORAGE" => Some("s3".to_string()),
        _ => None,
    });
    assert!(err_s3.is_err());
}

#[tokio::test]
async fn backup_copies_relay_and_whatsapp_session_databases() {
    use softagon_relay::storage::backup::{
        RELAY_BACKUP_FILE, WHATSAPP_BACKUP_FILE, backup_databases,
    };
    use sqlx::sqlite::{SqliteConnectOptions, SqlitePoolOptions};

    let dir = TempDir::new().unwrap();
    let wa_path = dir.path().join("wa.db");
    let cfg = SqliteConfig {
        relay_database_path: dir.path().join("relay.db"),
        whatsapp_database_path: wa_path.clone(),
        busy_timeout_ms: 5000,
        journal_mode: JournalMode::Wal,
    };
    let db = Database::connect(&cfg).await.unwrap();
    db.create_session("sess_bk", "backup-me", "connected", Some("pt"))
        .await
        .unwrap();

    // Stand-in for the WhatsApp session store (the real one is owned by whatsapp-rust).
    let wa_pool = SqlitePoolOptions::new()
        .max_connections(1)
        .connect_with(
            SqliteConnectOptions::new()
                .filename(&wa_path)
                .create_if_missing(true),
        )
        .await
        .unwrap();
    sqlx::query("CREATE TABLE device (id INTEGER PRIMARY KEY, key BLOB)")
        .execute(&wa_pool)
        .await
        .unwrap();
    sqlx::query("INSERT INTO device (id, key) VALUES (1, x'deadbeef')")
        .execute(&wa_pool)
        .await
        .unwrap();
    wa_pool.close().await;

    let out = dir.path().join("out").join("nested");
    let report = backup_databases(db.pool(), &wa_path, &out).await.unwrap();
    assert_eq!(report.relay, out.join(RELAY_BACKUP_FILE));
    assert_eq!(report.whatsapp, Some(out.join(WHATSAPP_BACKUP_FILE)));

    let relay_copy = SqlitePoolOptions::new()
        .connect_with(SqliteConnectOptions::new().filename(&report.relay))
        .await
        .unwrap();
    let (name,): (String,) = sqlx::query_as("SELECT name FROM sessions WHERE id = 'sess_bk'")
        .fetch_one(&relay_copy)
        .await
        .unwrap();
    assert_eq!(name, "backup-me");

    let wa_copy = SqlitePoolOptions::new()
        .connect_with(SqliteConnectOptions::new().filename(report.whatsapp.as_ref().unwrap()))
        .await
        .unwrap();
    let (n,): (i64,) = sqlx::query_as("SELECT COUNT(*) FROM device WHERE id = 1")
        .fetch_one(&wa_copy)
        .await
        .unwrap();
    assert_eq!(n, 1);

    // Running again over the same directory replaces the files instead of failing.
    backup_databases(db.pool(), &wa_path, &out).await.unwrap();
}

#[tokio::test]
async fn backup_skips_missing_whatsapp_db_and_rejects_file_paths() {
    use softagon_relay::storage::backup::backup_databases;

    let dir = TempDir::new().unwrap();
    let cfg = SqliteConfig {
        relay_database_path: dir.path().join("relay.db"),
        whatsapp_database_path: dir.path().join("never-created.db"),
        busy_timeout_ms: 5000,
        journal_mode: JournalMode::Wal,
    };
    let db = Database::connect(&cfg).await.unwrap();

    let out = dir.path().join("bk");
    let report = backup_databases(db.pool(), &cfg.whatsapp_database_path, &out)
        .await
        .unwrap();
    assert!(report.whatsapp.is_none());
    assert!(!cfg.whatsapp_database_path.exists());

    let legacy_file_style = dir.path().join("old-style.db");
    assert!(
        backup_databases(db.pool(), &cfg.whatsapp_database_path, &legacy_file_style)
            .await
            .is_err()
    );
}

#[tokio::test]
async fn pairing_links_survive_restart_and_store_only_token_hash() {
    use softagon_relay::core::pairing::{PairingLinkStore, hash_token};

    let dir = TempDir::new().unwrap();
    let cfg = SqliteConfig {
        relay_database_path: dir.path().join("relay.db"),
        whatsapp_database_path: dir.path().join("wa.db"),
        busy_timeout_ms: 5000,
        journal_mode: JournalMode::Wal,
    };
    let db = Database::connect(&cfg).await.unwrap();
    db.create_session("sess_pair", "main", "pairing", None)
        .await
        .unwrap();

    let link = PairingLinkStore::with_database(db.clone())
        .create("sess_pair", Some(600))
        .await;

    // Raw token is never written to SQLite, only its SHA-256.
    let (stored,): (String,) = sqlx::query_as("SELECT token_hash FROM pairing_links")
        .fetch_one(db.pool())
        .await
        .unwrap();
    assert_eq!(stored, hash_token(&link.token));
    assert_ne!(stored, link.token);

    // A fresh store (simulated restart, e.g. Grok Bot computer woke up) still resolves it.
    let restarted = PairingLinkStore::with_database(db.clone());
    let found = restarted
        .get_valid(&link.token)
        .await
        .expect("link survives");
    assert_eq!(found.session_id, "sess_pair");
    assert_eq!(restarted.try_mark_reconnect(&link.token).await, Some(true));
    assert_eq!(restarted.try_mark_reconnect(&link.token).await, Some(false));
    assert!(restarted.get_valid("not-a-token").await.is_none());

    // Invalidation (e.g. after connect) removes it everywhere.
    restarted.invalidate(&link.token).await;
    assert!(
        PairingLinkStore::with_database(db.clone())
            .get_valid(&link.token)
            .await
            .is_none()
    );

    // Expired persisted links are rejected and cleaned up.
    let short = PairingLinkStore::with_database(db.clone())
        .create("sess_pair", Some(60))
        .await;
    sqlx::query("UPDATE pairing_links SET expires_at = '2000-01-01T00:00:00Z'")
        .execute(db.pool())
        .await
        .unwrap();
    assert!(
        PairingLinkStore::with_database(db.clone())
            .get_valid(&short.token)
            .await
            .is_none()
    );
    let (left,): (i64,) = sqlx::query_as("SELECT COUNT(*) FROM pairing_links")
        .fetch_one(db.pool())
        .await
        .unwrap();
    assert_eq!(left, 0);
}

#[test]
fn config_whatsapp_announce_online_defaults_true_and_can_be_disabled() {
    let key = "0123456789abcdef0123456789abcdef";
    let default_cfg = AppConfig::from_lookup(|k| match k {
        "RELAY_API_KEY" => Some(key.to_string()),
        _ => None,
    })
    .unwrap();
    assert!(default_cfg.whatsapp_announce_online);

    let disabled = AppConfig::from_lookup(|k| match k {
        "RELAY_API_KEY" => Some(key.to_string()),
        "WHATSAPP_ANNOUNCE_ONLINE" => Some("false".to_string()),
        _ => None,
    })
    .unwrap();
    assert!(!disabled.whatsapp_announce_online);

    let invalid = AppConfig::from_lookup(|k| match k {
        "RELAY_API_KEY" => Some(key.to_string()),
        "WHATSAPP_ANNOUNCE_ONLINE" => Some("maybe".to_string()),
        _ => None,
    });
    assert!(invalid.is_err());
}
