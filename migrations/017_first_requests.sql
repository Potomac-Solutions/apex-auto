-- 017: a first request from someone without an account. They give a name and a phone (an email if
-- they like) and follow the request on a private page. The call itself carries the name and phone
-- as caller_name and caller_phone, like a phone call; the counter matches it to a customer.
CREATE TABLE first_requests (
  call_id    INTEGER PRIMARY KEY REFERENCES calls (id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  phone      TEXT NOT NULL,
  email      TEXT,
  business   TEXT NOT NULL DEFAULT '',
  notify     INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);
CREATE INDEX first_requests_phone ON first_requests (phone, created_at);

-- The private page's links. Only a hash is kept. Each update the counter sends makes a fresh one,
-- because the token itself is never stored and so can't be sent again.
CREATE TABLE follow_links (
  id         INTEGER PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  call_id    INTEGER NOT NULL REFERENCES calls (id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX follow_links_call ON follow_links (call_id);
