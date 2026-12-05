CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  avatar TEXT NOT NULL
);

CREATE TABLE posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  body TEXT NOT NULL,
  hieroglyphics TEXT NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX index_posts_on_user_id ON posts(user_id);

CREATE TABLE favorites (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  post_id INTEGER NOT NULL REFERENCES posts(id),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX index_favorites_on_user_id ON favorites(user_id);
CREATE INDEX index_favorites_on_post_id ON favorites(post_id);

INSERT INTO users (id, name, avatar) VALUES
  (1, '𓎡𓃭𓇋𓍯𓏤𓄿𓏏𓂋𓄿', '/cleopatra.png'),
  (2, '𓎡𓎛𓈖𓅱𓅓 𓎡𓎛𓅱𓆑𓅱', '/world_giza_sphynx.png'),
  (3, '𓏏𓅱𓏏𓄿𓈖𓎡𓎛𓄿𓅓𓅱𓈖', '/Tut_Ankh_Amon_tsutankamen.png'),
  (4, '𓄿𓅓𓇋𓈖𓎛𓍯𓏏𓇋𓏤', '/cat_sphynx.png'),
  (5, '𓂧𓄿𓂋𓇋𓇋𓍯𓋴', '/pyramid.png');
