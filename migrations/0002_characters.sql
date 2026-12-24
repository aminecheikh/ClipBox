CREATE TABLE characters (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  look TEXT,
  lines TEXT NOT NULL DEFAULT '[]',
  person_id TEXT UNIQUE REFERENCES people (id) ON DELETE SET NULL,
  created_at INTEGER NOT NULL
) STRICT;
INSERT INTO characters (id, name, person_id, created_at) SELECT id, name, id, created_at FROM people;
CREATE TABLE scene_words (
  place TEXT PRIMARY KEY,
  words TEXT NOT NULL
) STRICT;
