use std::collections::HashMap;
use std::sync::Arc;

use chrono::{DateTime, Duration, Utc};
use rand::RngCore;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use tokio::sync::RwLock;
use tracing::warn;

use crate::storage::database::Database;

pub const DEFAULT_PAIR_LINK_TTL_SECONDS: i64 = 600;
pub const MIN_PAIR_LINK_TTL_SECONDS: i64 = 60;
pub const MAX_PAIR_LINK_TTL_SECONDS: i64 = 1800;
pub const PAIR_LINK_RECONNECT_COOLDOWN_SECONDS: i64 = 10;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PairingLinkRecord {
    pub token: String,
    pub session_id: String,
    pub created_at: DateTime<Utc>,
    pub expires_at: DateTime<Utc>,
    #[serde(skip)]
    pub last_reconnect_at: Option<DateTime<Utc>>,
}

/// Zero-login pairing links (`/pair/{token}`).
///
/// Links are cached in memory and, when a [`Database`] is attached, also persisted
/// (SHA-256 of the token only) so they survive a process restart — e.g. a Grok Bot
/// computer that hibernates and has Relay restarted by the watchdog routine while
/// the owner is still scanning the QR code. It also lets a link created by one
/// process (`mcp --stdio`) be served by another (`serve`) sharing the same `relay.db`.
#[derive(Debug, Clone, Default)]
pub struct PairingLinkStore {
    inner: Arc<RwLock<HashMap<String, PairingLinkRecord>>>,
    db: Option<Database>,
}

pub fn hash_token(token: &str) -> String {
    hex::encode(Sha256::digest(token.as_bytes()))
}

fn parse_ts(raw: &str) -> Option<DateTime<Utc>> {
    DateTime::parse_from_rfc3339(raw)
        .ok()
        .map(|d| d.with_timezone(&Utc))
}

impl PairingLinkStore {
    /// Memory-only store (links are lost on restart).
    pub fn new() -> Self {
        Self::default()
    }

    /// Store backed by `relay.db` so links survive restarts.
    pub fn with_database(db: Database) -> Self {
        Self {
            inner: Arc::default(),
            db: Some(db),
        }
    }

    pub async fn create(&self, session_id: &str, ttl_seconds: Option<i64>) -> PairingLinkRecord {
        let ttl = ttl_seconds
            .unwrap_or(DEFAULT_PAIR_LINK_TTL_SECONDS)
            .clamp(MIN_PAIR_LINK_TTL_SECONDS, MAX_PAIR_LINK_TTL_SECONDS);

        let mut bytes = [0u8; 32];
        rand::rng().fill_bytes(&mut bytes);
        let token = hex::encode(bytes);

        let now = Utc::now();
        let record = PairingLinkRecord {
            token: token.clone(),
            session_id: session_id.to_string(),
            created_at: now,
            expires_at: now + Duration::seconds(ttl),
            last_reconnect_at: None,
        };

        if let Some(db) = &self.db
            && let Err(err) = db
                .insert_pairing_link(
                    &hash_token(&token),
                    session_id,
                    record.created_at,
                    record.expires_at,
                )
                .await
        {
            // Degrade gracefully to memory-only: pairing still works until restart.
            warn!(error = %err, "failed to persist pairing link; keeping it in memory only");
        }

        let mut guard = self.inner.write().await;
        // Prune expired tokens on write
        guard.retain(|_, v| v.expires_at > now);
        guard.insert(token, record.clone());
        record
    }

    /// Loads a persisted link into the memory cache after a restart.
    async fn load_from_db(&self, token: &str) -> Option<PairingLinkRecord> {
        let db = self.db.as_ref()?;
        let row = match db.get_pairing_link(&hash_token(token)).await {
            Ok(row) => row?,
            Err(err) => {
                warn!(error = %err, "failed to load pairing link");
                return None;
            }
        };
        let expires_at = parse_ts(&row.expires_at)?;
        if expires_at <= Utc::now() {
            let _ = db.delete_pairing_link(&row.token_hash).await;
            return None;
        }
        let record = PairingLinkRecord {
            token: token.to_string(),
            session_id: row.session_id,
            created_at: parse_ts(&row.created_at).unwrap_or_else(Utc::now),
            expires_at,
            last_reconnect_at: None,
        };
        self.inner
            .write()
            .await
            .entry(token.to_string())
            .or_insert_with(|| record.clone());
        Some(record)
    }

    pub async fn get_valid(&self, token: &str) -> Option<PairingLinkRecord> {
        let now = Utc::now();
        let cached = {
            let guard = self.inner.read().await;
            guard.get(token).cloned()
        };
        match cached {
            Some(rec) if rec.expires_at > now => Some(rec),
            Some(_) => None,
            None => self.load_from_db(token).await,
        }
    }

    /// Checks and records a reconnect attempt for this pairing token.
    /// Returns `Ok(true)` if allowed, `Ok(false)` if still within cooldown,
    /// or `Err(())` if token is missing/expired.
    pub async fn try_mark_reconnect(&self, token: &str) -> Result<bool, ()> {
        // Make sure a persisted link is cached before mutating cooldown state.
        if self.get_valid(token).await.is_none() {
            return Err(());
        }
        let now = Utc::now();
        let mut guard = self.inner.write().await;
        let Some(rec) = guard.get_mut(token) else {
            return Err(());
        };
        if rec.expires_at <= now {
            guard.remove(token);
            return Err(());
        }
        if let Some(last) = rec.last_reconnect_at
            && (now - last).num_seconds() < PAIR_LINK_RECONNECT_COOLDOWN_SECONDS
        {
            return Ok(false);
        }
        rec.last_reconnect_at = Some(now);
        Ok(true)
    }

    pub async fn invalidate(&self, token: &str) {
        self.inner.write().await.remove(token);
        if let Some(db) = &self.db
            && let Err(err) = db.delete_pairing_link(&hash_token(token)).await
        {
            warn!(error = %err, "failed to delete persisted pairing link");
        }
    }

    pub async fn invalidate_for_session(&self, session_id: &str) {
        self.inner
            .write()
            .await
            .retain(|_, v| v.session_id != session_id);
        if let Some(db) = &self.db
            && let Err(err) = db.delete_pairing_links_for_session(session_id).await
        {
            warn!(error = %err, "failed to delete persisted pairing links");
        }
    }
}
