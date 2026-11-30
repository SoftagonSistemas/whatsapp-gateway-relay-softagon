-- Zero-login pairing links survive process restarts (e.g. Grok Bot computer
-- hibernation + watchdog restart). Only the SHA-256 of the token is stored, so
-- a leaked database/backup cannot be replayed as a pairing URL.
CREATE TABLE IF NOT EXISTS pairing_links (
    token_hash TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_pairing_links_expires ON pairing_links(expires_at);
CREATE INDEX IF NOT EXISTS idx_pairing_links_session ON pairing_links(session_id);
