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

CREATE TRIGGER results_change_with_changed_athletes AFTER UPDATE OF name ON athletes BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_new_categories AFTER INSERT ON categories BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_changed_categories AFTER UPDATE OF tournament_id, discipline, gender, age_label, weight_label, grade_group_id, age_division_id ON categories BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_deleted_categories AFTER DELETE ON categories BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_changed_brackets AFTER UPDATE OF category_id ON brackets BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_new_matches AFTER INSERT ON matches BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_changed_matches AFTER UPDATE OF bracket_id, athlete_red_id, athlete_blue_id, winner_id, next_match_id, forfeited_athlete_id, status ON matches BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_deleted_matches AFTER DELETE ON matches BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_new_registrations AFTER INSERT ON registrations BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_changed_registrations AFTER UPDATE OF athlete_id, category_id, weigh_in_status, club_id ON registrations BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_deleted_registrations AFTER DELETE ON registrations BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_new_poomsae_scores AFTER INSERT ON poomsae_scores BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_changed_poomsae_scores AFTER UPDATE OF registration_id, score ON poomsae_scores BEGIN DELETE FROM calculated_results; END;

CREATE TRIGGER results_change_with_deleted_poomsae_scores AFTER DELETE ON poomsae_scores BEGIN DELETE FROM calculated_results; END;
