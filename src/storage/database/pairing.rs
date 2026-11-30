use chrono::{DateTime, SecondsFormat, Utc};
use sqlx::FromRow;

use super::{Database, DbError};

#[derive(Debug, Clone, FromRow)]
pub struct PairingLinkRow {
    pub token_hash: String,
    pub session_id: String,
    pub created_at: String,
    pub expires_at: String,
}

/// Fixed-width UTC timestamps so SQL string comparison matches chronological order.
fn fmt_ts(ts: DateTime<Utc>) -> String {
    ts.to_rfc3339_opts(SecondsFormat::Secs, true)
}

impl Database {
    pub async fn insert_pairing_link(
        &self,
        token_hash: &str,
        session_id: &str,
        created_at: DateTime<Utc>,
        expires_at: DateTime<Utc>,
    ) -> Result<(), DbError> {
        // Opportunistic cleanup keeps the table tiny without a background task.
        sqlx::query("DELETE FROM pairing_links WHERE expires_at <= ?1")
            .bind(fmt_ts(created_at))
            .execute(self.pool())
            .await?;
        sqlx::query(
            r#"
            INSERT OR REPLACE INTO pairing_links (token_hash, session_id, created_at, expires_at)
            VALUES (?1, ?2, ?3, ?4)
            "#,
        )
        .bind(token_hash)
        .bind(session_id)
        .bind(fmt_ts(created_at))
        .bind(fmt_ts(expires_at))
        .execute(self.pool())
        .await?;
        Ok(())
    }

    pub async fn get_pairing_link(
        &self,
        token_hash: &str,
    ) -> Result<Option<PairingLinkRow>, DbError> {
        let row = sqlx::query_as::<_, PairingLinkRow>(
            "SELECT token_hash, session_id, created_at, expires_at FROM pairing_links WHERE token_hash = ?1",
        )
        .bind(token_hash)
        .fetch_optional(self.pool())
        .await?;
        Ok(row)
    }

    pub async fn delete_pairing_link(&self, token_hash: &str) -> Result<(), DbError> {
        sqlx::query("DELETE FROM pairing_links WHERE token_hash = ?1")
            .bind(token_hash)
            .execute(self.pool())
            .await?;
        Ok(())
    }

    pub async fn delete_pairing_links_for_session(&self, session_id: &str) -> Result<(), DbError> {
        sqlx::query("DELETE FROM pairing_links WHERE session_id = ?1")
            .bind(session_id)
            .execute(self.pool())
            .await?;
        Ok(())
    }
}
