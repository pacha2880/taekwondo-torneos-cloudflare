CREATE TABLE accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  firebase_uid TEXT NOT NULL CHECK (length(firebase_uid) <= 128),
  email TEXT NOT NULL CHECK (length(email) <= 254),
  name TEXT CHECK (length(name) <= 120),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active in (0, 1)),
  created_at TEXT NOT NULL CHECK (created_at glob '????-??-?? ??:??:??.??????'),
  UNIQUE (firebase_uid)
) STRICT;

CREATE TABLE clubs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL CHECK (length(name) <= 120),
  UNIQUE (name)
) STRICT;

CREATE TABLE team_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL CHECK (length(username) <= 60),
  password_hash TEXT NOT NULL CHECK (length(password_hash) <= 255),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active in (0, 1)),
  UNIQUE (username)
) STRICT;

CREATE TABLE tournaments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL CHECK (length(name) <= 150),
  date TEXT NOT NULL CHECK (date(date) is date),
  location TEXT NOT NULL CHECK (length(location) <= 150),
  status TEXT NOT NULL CHECK (status in ('DRAFT', 'REGISTRATION_OPEN', 'WEIGH_IN', 'IN_PROGRESS', 'FINISHED')),
  registration_deadline TEXT CHECK (registration_deadline glob '????-??-?? ??:??:??.??????'),
  points_gold INTEGER NOT NULL DEFAULT 7,
  points_silver INTEGER NOT NULL DEFAULT 3,
  points_bronze INTEGER NOT NULL DEFAULT 1,
  points_without_fight INTEGER NOT NULL DEFAULT 1,
  points_festival INTEGER NOT NULL DEFAULT 7,
  matches_start_at TEXT CHECK (matches_start_at glob '????-??-?? ??:??:??.??????'),
  match_duration_minutes INTEGER NOT NULL DEFAULT 10,
  correction_window_minutes INTEGER NOT NULL DEFAULT 30,
  closing_emails_queued_at TEXT CHECK (closing_emails_queued_at glob '????-??-?? ??:??:??.??????')
) STRICT;

CREATE TABLE age_divisions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tournament_id INTEGER NOT NULL,
  position INTEGER NOT NULL,
  name TEXT NOT NULL CHECK (length(name) <= 60),
  from_age INTEGER NOT NULL,
  FOREIGN KEY (tournament_id) REFERENCES tournaments (id)
) STRICT;

CREATE TABLE areas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tournament_id INTEGER NOT NULL,
  name TEXT NOT NULL CHECK (length(name) <= 60),
  color TEXT NOT NULL CHECK (length(color) <= 7),
  UNIQUE (tournament_id, name),
  FOREIGN KEY (tournament_id) REFERENCES tournaments (id)
) STRICT;

CREATE TABLE athletes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL CHECK (length(name) <= 120),
  ci TEXT CHECK (length(ci) <= 12),
  birth_date TEXT NOT NULL CHECK (date(birth_date) is birth_date),
  gender TEXT NOT NULL CHECK (gender in ('MALE', 'FEMALE')),
  grade TEXT NOT NULL CHECK (grade in ('KUP_10', 'KUP_9', 'KUP_8', 'KUP_7', 'KUP_6', 'KUP_5', 'KUP_4', 'KUP_3', 'KUP_2', 'KUP_1', 'DAN')),
  weight_kg REAL NOT NULL,
  height_cm INTEGER,
  club_id INTEGER NOT NULL,
  account_id INTEGER,
  FOREIGN KEY (account_id) REFERENCES accounts (id),
  FOREIGN KEY (club_id) REFERENCES clubs (id)
) STRICT;

CREATE INDEX ix_athletes_account_id ON athletes (account_id);

CREATE UNIQUE INDEX ix_athletes_ci ON athletes (ci);

CREATE TABLE grade_groups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tournament_id INTEGER NOT NULL,
  position INTEGER NOT NULL,
  name TEXT NOT NULL CHECK (length(name) <= 60),
  from_grade TEXT NOT NULL CHECK (from_grade in ('KUP_10', 'KUP_9', 'KUP_8', 'KUP_7', 'KUP_6', 'KUP_5', 'KUP_4', 'KUP_3', 'KUP_2', 'KUP_1', 'DAN')),
  poomsae_min_gold REAL,
  poomsae_min_silver REAL,
  poomsae_min_bronze REAL,
  FOREIGN KEY (tournament_id) REFERENCES tournaments (id)
) STRICT;

CREATE TABLE outbox_emails (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tournament_id INTEGER NOT NULL,
  account_id INTEGER,
  to_email TEXT NOT NULL CHECK (length(to_email) <= 254),
  subject TEXT NOT NULL CHECK (length(subject) <= 200),
  body TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status in ('PENDING', 'SENT', 'FAILED', 'HELD')),
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT CHECK (length(last_error) <= 500),
  created_at TEXT NOT NULL CHECK (created_at glob '????-??-?? ??:??:??.??????'),
  sent_at TEXT CHECK (sent_at glob '????-??-?? ??:??:??.??????'),
  FOREIGN KEY (account_id) REFERENCES accounts (id),
  FOREIGN KEY (tournament_id) REFERENCES tournaments (id)
) STRICT;

CREATE INDEX ix_outbox_emails_tournament_id ON outbox_emails (tournament_id);

CREATE TABLE team_user_roles (
  user_id INTEGER NOT NULL,
  role TEXT NOT NULL CHECK (role in ('ADMIN', 'CONTROL_TABLE', 'INSPECTOR', 'WEIGH_IN', 'AWARDS')),
  PRIMARY KEY (user_id, role),
  FOREIGN KEY (user_id) REFERENCES team_users (id)
) STRICT;

CREATE TABLE categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tournament_id INTEGER NOT NULL,
  discipline TEXT NOT NULL CHECK (discipline in ('SPARRING', 'POOMSAE')),
  gender TEXT NOT NULL CHECK (gender in ('MALE', 'FEMALE')),
  age_label TEXT NOT NULL CHECK (length(age_label) <= 60),
  min_age INTEGER NOT NULL,
  max_age INTEGER,
  weight_label TEXT NOT NULL CHECK (length(weight_label) <= 60),
  min_weight REAL,
  max_weight REAL,
  rounds_to_win INTEGER NOT NULL,
  grade_group_id INTEGER,
  age_division_id INTEGER NOT NULL,
  weight_position INTEGER,
  area_id INTEGER,
  FOREIGN KEY (age_division_id) REFERENCES age_divisions (id),
  FOREIGN KEY (area_id) REFERENCES areas (id),
  FOREIGN KEY (grade_group_id) REFERENCES grade_groups (id),
  FOREIGN KEY (tournament_id) REFERENCES tournaments (id)
) STRICT;

CREATE TABLE weight_limits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  age_division_id INTEGER NOT NULL,
  gender TEXT NOT NULL CHECK (gender in ('MALE', 'FEMALE')),
  position INTEGER NOT NULL,
  upper_limit REAL NOT NULL,
  FOREIGN KEY (age_division_id) REFERENCES age_divisions (id)
) STRICT;

CREATE TABLE brackets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER,
  tournament_id INTEGER,
  name TEXT CHECK (length(name) <= 60),
  size INTEGER NOT NULL,
  generated_at TEXT NOT NULL CHECK (generated_at glob '????-??-?? ??:??:??.??????'),
  UNIQUE (category_id),
  FOREIGN KEY (category_id) REFERENCES categories (id),
  FOREIGN KEY (tournament_id) REFERENCES tournaments (id)
) STRICT;

CREATE TABLE registrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  athlete_id INTEGER NOT NULL,
  category_id INTEGER NOT NULL,
  weigh_in_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (weigh_in_status in ('PENDING', 'FAILED_FIRST', 'SECOND_ALLOWED', 'CLEARED', 'DISQUALIFIED', 'NO_SHOW', 'NOT_REQUIRED')),
  first_weight_kg REAL,
  second_weight_kg REAL,
  poomsae_absence TEXT CHECK (poomsae_absence in ('NO_SHOW', 'WITHDRAWN')),
  award_delivered_at TEXT CHECK (award_delivered_at glob '????-??-?? ??:??:??.??????'),
  award_delivered_by TEXT CHECK (length(award_delivered_by) <= 60),
  registered_by_account_id INTEGER,
  UNIQUE (athlete_id, category_id),
  FOREIGN KEY (athlete_id) REFERENCES athletes (id),
  FOREIGN KEY (category_id) REFERENCES categories (id),
  FOREIGN KEY (registered_by_account_id) REFERENCES accounts (id)
) STRICT;

CREATE TABLE matches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bracket_id INTEGER NOT NULL,
  round_number INTEGER NOT NULL,
  slot INTEGER NOT NULL,
  athlete_red_id INTEGER,
  athlete_blue_id INTEGER,
  winner_id INTEGER,
  next_match_id INTEGER,
  forfeited_athlete_id INTEGER,
  status TEXT NOT NULL CHECK (status in ('PENDING', 'BYE', 'FINISHED', 'WALKOVER', 'NO_CONTEST')),
  area_id INTEGER,
  queue_position INTEGER,
  phase TEXT NOT NULL DEFAULT 'PENDING' CHECK (phase in ('PENDING', 'CALLED', 'READY')),
  red_inspected INTEGER NOT NULL DEFAULT 0 CHECK (red_inspected in (0, 1)),
  blue_inspected INTEGER NOT NULL DEFAULT 0 CHECK (blue_inspected in (0, 1)),
  finished_at TEXT CHECK (finished_at glob '????-??-?? ??:??:??.??????'),
  win_method TEXT CHECK (win_method in ('POINTS', 'WITHDRAWAL', 'DISQUALIFICATION')),
  result_recorded_by TEXT CHECK (length(result_recorded_by) <= 60),
  UNIQUE (bracket_id, round_number, slot),
  FOREIGN KEY (area_id) REFERENCES areas (id),
  FOREIGN KEY (athlete_blue_id) REFERENCES athletes (id),
  FOREIGN KEY (athlete_red_id) REFERENCES athletes (id),
  FOREIGN KEY (bracket_id) REFERENCES brackets (id),
  FOREIGN KEY (forfeited_athlete_id) REFERENCES athletes (id),
  FOREIGN KEY (next_match_id) REFERENCES matches (id),
  FOREIGN KEY (winner_id) REFERENCES athletes (id)
) STRICT;

CREATE TABLE poomsae_score_corrections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  registration_id INTEGER NOT NULL,
  corrected_by TEXT NOT NULL CHECK (length(corrected_by) <= 60),
  corrected_at TEXT NOT NULL CHECK (corrected_at glob '????-??-?? ??:??:??.??????'),
  previous_score REAL NOT NULL,
  FOREIGN KEY (registration_id) REFERENCES registrations (id)
) STRICT;

CREATE INDEX ix_poomsae_score_corrections_registration_id ON poomsae_score_corrections (registration_id);

CREATE TABLE poomsae_scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  registration_id INTEGER NOT NULL,
  score REAL NOT NULL,
  recorded_by TEXT NOT NULL CHECK (length(recorded_by) <= 60),
  recorded_at TEXT NOT NULL CHECK (recorded_at glob '????-??-?? ??:??:??.??????'),
  UNIQUE (registration_id),
  FOREIGN KEY (registration_id) REFERENCES registrations (id)
) STRICT;

CREATE TABLE match_corrections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  match_id INTEGER NOT NULL,
  corrected_by TEXT NOT NULL CHECK (length(corrected_by) <= 60),
  corrected_at TEXT NOT NULL CHECK (corrected_at glob '????-??-?? ??:??:??.??????'),
  previous TEXT NOT NULL CHECK (json_valid(previous)),
  FOREIGN KEY (match_id) REFERENCES matches (id)
) STRICT;

CREATE INDEX ix_match_corrections_match_id ON match_corrections (match_id);

CREATE TABLE round_scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  match_id INTEGER NOT NULL,
  round_number INTEGER NOT NULL,
  red_points INTEGER NOT NULL,
  blue_points INTEGER NOT NULL,
  round_winner_id INTEGER,
  recorded_by TEXT CHECK (length(recorded_by) <= 60),
  UNIQUE (match_id, round_number),
  FOREIGN KEY (match_id) REFERENCES matches (id),
  FOREIGN KEY (round_winner_id) REFERENCES athletes (id)
) STRICT;

CREATE INDEX ix_registrations_category_id ON registrations (category_id);

CREATE INDEX ix_matches_area_id ON matches (area_id);

CREATE INDEX ix_categories_tournament_id ON categories (tournament_id);

CREATE TABLE calculated_results (
  tournament_id INTEGER NOT NULL,
  name TEXT NOT NULL CHECK (name in ('podiums', 'ranking')),
  body TEXT NOT NULL CHECK (json_valid(body)),
  PRIMARY KEY (tournament_id, name)
) STRICT, WITHOUT ROWID;

CREATE TRIGGER results_change_with_changed_tournaments AFTER UPDATE OF points_gold, points_silver, points_bronze, points_without_fight, points_festival ON tournaments BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_changed_age_divisions AFTER UPDATE OF position ON age_divisions BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_changed_grade_groups AFTER UPDATE OF name, poomsae_min_gold, poomsae_min_silver, poomsae_min_bronze ON grade_groups BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_changed_clubs AFTER UPDATE OF name ON clubs BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_changed_athletes AFTER UPDATE OF name, club_id ON athletes BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_new_categories AFTER INSERT ON categories BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_changed_categories AFTER UPDATE OF tournament_id, discipline, gender, age_label, weight_label, grade_group_id, age_division_id ON categories BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_deleted_categories AFTER DELETE ON categories BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_changed_brackets AFTER UPDATE OF category_id ON brackets BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_new_matches AFTER INSERT ON matches BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_changed_matches AFTER UPDATE OF bracket_id, athlete_red_id, athlete_blue_id, winner_id, next_match_id, forfeited_athlete_id, status ON matches BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_deleted_matches AFTER DELETE ON matches BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_new_registrations AFTER INSERT ON registrations BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_changed_registrations AFTER UPDATE OF athlete_id, category_id, weigh_in_status ON registrations BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_deleted_registrations AFTER DELETE ON registrations BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_new_poomsae_scores AFTER INSERT ON poomsae_scores BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_changed_poomsae_scores AFTER UPDATE OF registration_id, score ON poomsae_scores BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_deleted_poomsae_scores AFTER DELETE ON poomsae_scores BEGIN DELETE FROM calculated_results; END;
