CREATE TABLE IF NOT EXISTS chat_states (
    session_id TEXT NOT NULL,
    chat_jid TEXT NOT NULL,
    archived INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (session_id, chat_jid),
    FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_chat_states_session_archived
    ON chat_states (session_id, archived);
