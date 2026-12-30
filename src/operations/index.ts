import type { Operation } from "../api";
import { allow_second_weigh_in } from "./allow_second_weigh_in";
import { assign_areas_to_categories } from "./assign_areas_to_categories";
import { call_match_to_inspection } from "./call_match_to_inspection";
import { clear_absence } from "./clear_absence";
import { clear_weigh_in } from "./clear_weigh_in";
import { close_registration } from "./close_registration";
import { create_area } from "./create_area";
import { create_athlete } from "./create_athlete";
import { create_club } from "./create_club";
import { create_exhibition_bracket } from "./create_exhibition_bracket";
import { create_my_athlete } from "./create_my_athlete";
import { create_my_registration } from "./create_my_registration";
import { create_poomsae_score_correction } from "./create_poomsae_score_correction";
import { create_registration } from "./create_registration";
import { create_match_correction } from "./create_match_correction";
import { create_round_score } from "./create_round_score";
import { create_team_user } from "./create_team_user";
import { create_tournament } from "./create_tournament";
import { delete_area } from "./delete_area";
import { delete_exhibition_bracket } from "./delete_exhibition_bracket";
import { delete_my_registration } from "./delete_my_registration";
import { delete_registration } from "./delete_registration";
import { disqualify_for_weight } from "./disqualify_for_weight";
import { finish_tournament } from "./finish_tournament";
import { forfeit_match } from "./forfeit_match";
import { get_area_queue } from "./get_area_queue";
import { get_athlete } from "./get_athlete";
import { get_bracket } from "./get_bracket";
import { get_category } from "./get_category";
import { get_category_structure } from "./get_category_structure";
import { get_club } from "./get_club";
import { get_exhibition_bracket } from "./get_exhibition_bracket";
import { get_live_board } from "./get_live_board";
import { get_match } from "./get_match";
import { get_poomsae_ranking } from "./get_poomsae_ranking";
import { get_scoresheet } from "./get_scoresheet";
import { get_tournament } from "./get_tournament";
import { get_tournament_ranking } from "./get_tournament_ranking";
import { health_check } from "./health_check";
import { link_athlete_to_account } from "./link_athlete_to_account";
import { list_accounts } from "./list_accounts";
import { list_areas } from "./list_areas";
import { list_athlete_matches } from "./list_athlete_matches";
import { list_athletes } from "./list_athletes";
import { list_awards } from "./list_awards";
import { list_categories } from "./list_categories";
import { list_category_registrants } from "./list_category_registrants";
import { list_club_matches } from "./list_club_matches";
import { list_clubs } from "./list_clubs";
import { list_eligible_athletes } from "./list_eligible_athletes";
import { list_eligible_categories } from "./list_eligible_categories";
import { list_exhibition_brackets } from "./list_exhibition_brackets";
import { list_match_corrections } from "./list_match_corrections";
import { list_exhibition_candidates } from "./list_exhibition_candidates";
import { list_my_athlete_eligible_categories } from "./list_my_athlete_eligible_categories";
import { list_my_athletes } from "./list_my_athletes";
import { list_my_registrations } from "./list_my_registrations";
import { list_outbox } from "./list_outbox";
import { list_poomsae_score_corrections } from "./list_poomsae_score_corrections";
import { list_registrations } from "./list_registrations";
import { list_team_users } from "./list_team_users";
import { list_tournament_podiums } from "./list_tournament_podiums";
import { list_tournaments } from "./list_tournaments";
import { login } from "./login";
import { mark_award_delivered } from "./mark_award_delivered";
import { mark_absence } from "./mark_absence";
import { move_match_to_area } from "./move_match_to_area";
import { open_registration } from "./open_registration";
import { read_current_user } from "./read_current_user";
import { read_my_account } from "./read_my_account";
import { read_my_athlete } from "./read_my_athlete";
import { record_score } from "./record_score";
import { record_weigh_in } from "./record_weigh_in";
import { reorder_area_queue } from "./reorder_area_queue";
import { retry_outbox } from "./retry_outbox";
import { send_test_alert } from "./send_test_alert";
import { set_match_inspection } from "./set_match_inspection";
import { start_tournament } from "./start_tournament";
import { stream_live_board } from "./stream_live_board";
import { undo_forfeit } from "./undo_forfeit";
import { undo_match_call } from "./undo_match_call";
import { unlink_athlete_from_account } from "./unlink_athlete_from_account";
import { unmark_award_delivered } from "./unmark_award_delivered";
import { update_account } from "./update_account";
import { update_area } from "./update_area";
import { update_athlete } from "./update_athlete";
import { update_category_structure } from "./update_category_structure";
import { update_club } from "./update_club";
import { update_my_athlete } from "./update_my_athlete";
import { update_registration_category } from "./update_registration_category";
import { update_team_user } from "./update_team_user";
import { update_tournament } from "./update_tournament";

export const operations: Record<string, Operation | undefined> = {
  allow_second_weigh_in,
  assign_areas_to_categories,
  call_match_to_inspection,
  clear_absence,
  clear_weigh_in,
  close_registration,
  create_area,
  create_athlete,
  create_club,
  create_exhibition_bracket,
  create_my_athlete,
  create_my_registration,
  create_poomsae_score_correction,
  create_registration,
  create_match_correction,
  create_round_score,
  create_team_user,
  create_tournament,
  delete_area,
  delete_exhibition_bracket,
  delete_my_registration,
  delete_registration,
  disqualify_for_weight,
  finish_tournament,
  forfeit_match,
  get_area_queue,
  get_athlete,
  get_bracket,
  get_category,
  get_category_structure,
  get_club,
  get_exhibition_bracket,
  get_live_board,
  get_match,
  get_poomsae_ranking,
  get_scoresheet,
  get_tournament,
  get_tournament_ranking,
  health_check,
  link_athlete_to_account,
  list_accounts,
  list_areas,
  list_athlete_matches,
  list_athletes,
  list_awards,
  list_categories,
  list_category_registrants,
  list_club_matches,
  list_clubs,
  list_eligible_athletes,
  list_eligible_categories,
  list_exhibition_brackets,
  list_match_corrections,
  list_exhibition_candidates,
  list_my_athlete_eligible_categories,
  list_my_athletes,
  list_my_registrations,
  list_outbox,
  list_poomsae_score_corrections,
  list_registrations,
  list_team_users,
  list_tournament_podiums,
  list_tournaments,
  login,
  mark_award_delivered,
  mark_absence,
  move_match_to_area,
  open_registration,
  read_current_user,
  read_my_account,
  read_my_athlete,
  record_score,
  record_weigh_in,
  reorder_area_queue,
  retry_outbox,
  send_test_alert,
  set_match_inspection,
  start_tournament,
  stream_live_board,
  undo_forfeit,
  undo_match_call,
  unlink_athlete_from_account,
  unmark_award_delivered,
  update_account,
  update_area,
  update_athlete,
  update_category_structure,
  update_club,
  update_my_athlete,
  update_registration_category,
  update_team_user,
  update_tournament,
};
