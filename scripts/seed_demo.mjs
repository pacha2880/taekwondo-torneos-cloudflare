const DAY_MILLISECONDS = 86_400_000;
const CLUB_NAMES = ["Dojang Prueba Norte", "Dojang Prueba Sur", "Dojang Prueba Este"];
const FIRST_NAMES = {
  male: ["Mateo", "Santiago", "Diego", "Luis", "Carlos", "Andrés", "Bruno", "Marcelo", "Sebastián", "Joaquín", "Rodrigo", "Gabriel"],
  female: ["Valentina", "Camila", "Sofía", "Lucía", "Daniela", "Fernanda", "Paola", "Andrea", "Mariana", "Isabella", "Carla", "Gabriela"],
};
const SURNAMES = ["Quispe", "Mamani", "Flores", "Condori", "Rojas", "Vargas", "Gutiérrez", "Choque", "Pérez", "Fernández", "Torrico", "Salazar", "Arce", "Cabrera", "Villarroel", "Rivera"];
const BEGINNERS = ["kup_10", "kup_9", "kup_8", "kup_7", "kup_6"];
const ADVANCED = ["kup_1", "dan"];
const CADETE_WITHOUT_CI_RATE = 0.3;
const CI_WITH_COMPLEMENT_RATE = 0.1;
const FIRST_CI_NOBODY_HAS = 90_000_000;
const LAST_CI_NOBODY_HAS = 99_999_999;
const KILOS_OVER_THE_LIMIT = 0.6;
const WINS_OF_THE_WINNER = [[true, true], [true, false, true], [false, true, true]];

const FESTIVAL = { division: "Festival", grades: BEGINNERS, ages: [5, 9], weights: [20, 35] };
const CADETE = { division: "Cadete", grades: BEGINNERS, ages: [12, 14] };
const JUNIOR = { division: "Junior", grades: BEGINNERS, ages: [15, 17] };
const MAYORES = { division: "Mayores", grades: ADVANCED, ages: [18, 29] };

const FESTIVAL_MALE = { ...FESTIVAL, gender: "male" };
const FESTIVAL_FEMALE = { ...FESTIVAL, gender: "female" };
const CADETE_MALE_41 = { ...CADETE, gender: "male", weights: [37.1, 41] };
const CADETE_MALE_45 = { ...CADETE, gender: "male", weights: [41.1, 45] };
const CADETE_MALE_53 = { ...CADETE, gender: "male", weights: [49.1, 53] };
const CADETE_FEMALE_41 = { ...CADETE, gender: "female", weights: [37.1, 41] };
const JUNIOR_MALE_63 = { ...JUNIOR, gender: "male", weights: [55.1, 63] };
const JUNIOR_FEMALE_55 = { ...JUNIOR, gender: "female", weights: [49.1, 55] };
const JUNIOR_FEMALE_63 = { ...JUNIOR, gender: "female", weights: [55.1, 63] };
const MAYORES_MALE_68 = { ...MAYORES, gender: "male", weights: [58.1, 68] };
const MAYORES_FEMALE_57 = { ...MAYORES, gender: "female", weights: [49.1, 57] };

const finishRoundsUpTo = (lastRound) => async (bracket) => {
  for (let round = 1; round <= lastRound; round++) for (const match of await bracket.findReadyMatches(round)) await bracket.finish(match);
};
const finishAllRounds = async (bracket) => finishRoundsUpTo(await bracket.countRounds())(bracket);
const finishSome = (round, count) => async (bracket) => {
  for (const match of (await bracket.findReadyMatches(round)).slice(0, count)) await bracket.finish(match);
};
const leaveOneHalfPlayed = (round, roundsPlayed) => async (bracket) => {
  for (const match of (await bracket.findReadyMatches(round)).slice(0, 1)) await bracket.recordRounds(match, [true, false].slice(0, roundsPlayed));
};

const DEMO_TOURNAMENTS = [
  { name: "Copa de Prueba (en preparación)", location: "La Paz, Bolivia", stage: "draft", daysUntilTournament: 120, daysUntilDeadline: 90, seed: 1, categories: [] },
  {
    name: "Copa de Prueba (inscripciones abiertas)",
    location: "Santa Cruz, Bolivia",
    stage: "registration_open",
    daysUntilTournament: 386,
    daysUntilDeadline: 365,
    seed: 2,
    categories: [
      { ...CADETE_MALE_45, registered: 6 },
      { ...CADETE_FEMALE_41, registered: 4 },
      { ...JUNIOR_MALE_63, registered: 5, notRegistered: 1 },
      { ...MAYORES_FEMALE_57, registered: 1 },
      { ...FESTIVAL_MALE, registered: 4 },
      { ...FESTIVAL_FEMALE, registered: 3 },
    ],
  },
  {
    name: "Copa de Prueba (pesaje)",
    location: "Sucre, Bolivia",
    stage: "weigh_in",
    daysUntilTournament: 14,
    daysUntilDeadline: 7,
    seed: 3,
    firstWeighInOutcomes: ["pending", "failed_first", "second_allowed", "disqualified", "cleared_in_second"],
    categories: [
      { ...CADETE_MALE_53, registered: 5 },
      { ...CADETE_FEMALE_41, registered: 1 },
      { ...JUNIOR_FEMALE_55, registered: 4 },
      { ...MAYORES_MALE_68, registered: 3 },
      { ...FESTIVAL_MALE, registered: 4 },
      { ...FESTIVAL_FEMALE, registered: 2 },
    ],
  },
  {
    name: "Copa de Prueba (en curso)",
    location: "Cochabamba, Bolivia",
    stage: "in_progress",
    daysUntilTournament: -11,
    daysUntilDeadline: 7,
    seed: 5,
    firstWeighInOutcomes: ["disqualified", "pending"],
    categories: [
      { ...CADETE_MALE_45, registered: 7, results: [finishAllRounds] },
      { ...CADETE_MALE_53, registered: 6, results: [finishAllRounds] },
      { ...CADETE_FEMALE_41, registered: 5, results: [finishRoundsUpTo(1), leaveOneHalfPlayed(2, 1)] },
      { ...JUNIOR_MALE_63, registered: 10, results: [finishRoundsUpTo(1), finishSome(2, 2), leaveOneHalfPlayed(2, 2)] },
      { ...JUNIOR_FEMALE_55, registered: 6, results: [finishSome(1, 1), leaveOneHalfPlayed(1, 1)] },
      { ...MAYORES_MALE_68, registered: 8, results: [finishRoundsUpTo(1), finishSome(2, 1), leaveOneHalfPlayed(2, 1)] },
      { ...MAYORES_FEMALE_57, registered: 5, notRegistered: 3 },
      { ...CADETE_MALE_41, registered: 1 },
      { ...JUNIOR_FEMALE_63, registered: 1 },
    ],
  },
  {
    name: "Copa de Prueba (finalizado)",
    location: "Tarija, Bolivia",
    stage: "finished",
    daysUntilTournament: -60,
    daysUntilDeadline: 7,
    seed: 4,
    firstWeighInOutcomes: ["disqualified", "pending"],
    categories: [
      { ...CADETE_MALE_45, registered: 3, results: [finishAllRounds] },
      { ...CADETE_FEMALE_41, registered: 4, results: [finishAllRounds] },
      { ...JUNIOR_FEMALE_55, registered: 5, results: [finishAllRounds] },
      { ...MAYORES_MALE_68, registered: 8, results: [finishAllRounds] },
      { ...MAYORES_FEMALE_57, registered: 1 },
    ],
  },
];

function createRepeatableChance(seed) {
  let state = seed;
  const fraction = () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
  const integer = (least, most) => least + Math.floor(fraction() * (most - least + 1));
  return { fraction, integer, pick: (options) => options[integer(0, options.length - 1)] };
}

const dayOf = (time) => new Date(time).toISOString().slice(0, 10);

const yearOf = (day) => Number(day.slice(0, 4));

const dayInTheYearItWasCreated = (day, createdFor) => (yearOf(day) === yearOf(createdFor) ? day : `${yearOf(createdFor)}-01-01`);

function inventCi(chance, usedCis) {
  const number = String(chance.integer(FIRST_CI_NOBODY_HAS, LAST_CI_NOBODY_HAS));
  if (usedCis.has(number)) return inventCi(chance, usedCis);
  usedCis.add(number);
  return chance.fraction() < CI_WITH_COMPLEMENT_RATE ? `${number}-1A` : number;
}

function inventAthlete({ division, gender, grades, ages, weights }, tournamentYear, chance, usedCis) {
  const goesWithoutCi = division === "Festival" || (division === "Cadete" && chance.fraction() < CADETE_WITHOUT_CI_RATE);
  const [youngest, oldest] = ages;
  const [lightest, heaviest] = weights;
  const twoDigits = (number) => String(number).padStart(2, "0");
  return {
    name: `${chance.pick(FIRST_NAMES[gender])} ${chance.pick(SURNAMES)} ${chance.pick(SURNAMES)}`,
    ci: goesWithoutCi ? null : inventCi(chance, usedCis),
    has_no_ci: goesWithoutCi,
    birth_date: `${tournamentYear - chance.integer(youngest, oldest)}-${twoDigits(chance.integer(1, 12))}-${twoDigits(chance.integer(1, 28))}`,
    gender,
    grade: chance.pick(grades),
    weight_kg: chance.integer(Math.round(lightest * 10), Math.round(heaviest * 10)) / 10,
  };
}

async function findSparringCategory(call, tournamentId, athleteId) {
  const eligible = await call("GET", `/api/v1/athletes/${athleteId}/eligible-categories?tournament_id=${tournamentId}`);
  const sparring = eligible.filter(({ discipline }) => discipline === "sparring");
  if (sparring.length !== 1) throw new Error(`El atleta ${athleteId} entra en ${sparring.length} categorías de combate y tenía que entrar en una`);
  return sparring[0].id;
}

async function enrollCategory(call, tournament, category, chance, clubIds, usedCis) {
  const { registered, notRegistered = 0 } = category;
  let categoryId;
  for (let position = 0; position < registered + notRegistered; position++) {
    const invented = inventAthlete(category, yearOf(tournament.date), chance, usedCis);
    const { id } = await call("POST", "/api/v1/athletes", { ...invented, club_id: chance.pick(clubIds) });
    categoryId ??= await findSparringCategory(call, tournament.id, id);
    if (position < registered) await call("POST", "/api/v1/registrations", { athlete_id: id, category_id: categoryId });
  }
  return categoryId;
}

async function weighIn(call, tournamentId, firstOutcomes) {
  const registrations = await call("GET", `/api/v1/registrations?tournament_id=${tournamentId}`);
  const weighable = registrations.filter(({ weigh_in_status }) => weigh_in_status !== "not_required");
  for (const [position, { id, athlete, category }] of weighable.entries()) {
    const outcome = firstOutcomes[position] ?? "cleared";
    const path = `/api/v1/registrations/${id}`;
    const weigh = (weight_kg) => call("POST", `${path}/weigh-in`, { weight_kg });
    if (outcome === "pending") continue;
    if (outcome !== "cleared") await weigh(Math.round((category.max_weight + KILOS_OVER_THE_LIMIT) * 10) / 10);
    if (outcome === "disqualified") await call("POST", `${path}/disqualify`);
    if (outcome === "second_allowed" || outcome === "cleared_in_second") await call("POST", `${path}/second-weigh-in`);
    if (outcome === "cleared" || outcome === "cleared_in_second") await weigh(athlete.weight_kg);
  }
}

function playBracket(call, categoryId, chance) {
  const readMatches = async () => (await call("GET", `/api/v1/categories/${categoryId}/bracket`)).matches;
  const isReady = ({ status, athlete_red_id, athlete_blue_id, round_scores }) => status === "pending" && athlete_red_id && athlete_blue_id && !round_scores.length;
  const recordRounds = async ({ id }, redWins) => {
    for (const [index, isRedWinner] of redWins.entries()) {
      const most = chance.integer(6, 14);
      const least = chance.integer(0, most - 1);
      await call("POST", `/api/v1/matches/${id}/rounds`, { round_number: index + 1, red_points: isRedWinner ? most : least, blue_points: isRedWinner ? least : most });
    }
  };
  return {
    recordRounds,
    countRounds: async () => Math.max(...(await readMatches()).map(({ round_number }) => round_number)),
    findReadyMatches: async (round) => (await readMatches()).filter((match) => match.round_number === round && isReady(match)).sort((one, other) => one.slot - other.slot),
    finish: (match) => {
      const isRedWinner = chance.fraction() < 0.5;
      return recordRounds(match, chance.pick(WINS_OF_THE_WINNER).map((isRoundOfTheWinner) => isRoundOfTheWinner === isRedWinner));
    },
  };
}

async function retouchStructure(call, tournamentId) {
  const path = `/api/v1/tournaments/${tournamentId}/category-structure`;
  const structure = await call("GET", path);
  const grade_groups = structure.grade_groups.map(({ id, name, from_grade }, position) => ({ id, name: position === 0 ? "Iniciación" : name, from_grade }));
  const age_divisions = structure.age_divisions
    .slice(1)
    .map(({ id, name, from_age, weight_limits }) => ({ id, name, from_age, weight_limits: name === "Junior" ? { ...weight_limits, male: [48, 55, 63, 68, 73] } : weight_limits }));
  await call("PUT", path, { grade_groups, age_divisions });
}

async function seedTournament(call, demo, now, clubIds, usedCis) {
  const { name, location, stage, daysUntilTournament, daysUntilDeadline, seed, categories, firstWeighInOutcomes } = demo;
  const deadline = now + daysUntilDeadline * DAY_MILLISECONDS;
  const wantedDate = dayOf(now + daysUntilTournament * DAY_MILLISECONDS);
  const firstDateAfterDeadline = dayOf(deadline + DAY_MILLISECONDS);
  const date = wantedDate > firstDateAfterDeadline ? wantedDate : firstDateAfterDeadline;
  const { id } = await call("POST", "/api/v1/tournaments", { name, date, location });
  const path = `/api/v1/tournaments/${id}`;
  await call("PATCH", path, { registration_deadline: new Date(deadline).toISOString() });
  if (stage === "draft") return retouchStructure(call, id);

  await call("POST", `${path}/open-registration`);
  const chance = createRepeatableChance(seed);
  const categoryIds = [];
  for (const category of categories) categoryIds.push(await enrollCategory(call, { id, date }, category, chance, clubIds, usedCis));
  if (stage === "registration_open") return;

  await call("POST", `${path}/close-registration`);
  if (date !== wantedDate) await call("PATCH", path, { date: dayInTheYearItWasCreated(wantedDate, date) });
  await weighIn(call, id, firstWeighInOutcomes);
  if (stage === "weigh_in") return;

  await call("POST", `${path}/start`);
  for (const [position, { results = [] }] of categories.entries()) for (const play of results) await play(playBracket(call, categoryIds[position], chance));
  if (stage === "finished") return call("POST", `${path}/finish`);
  const champions = await call("GET", `${path}/exhibition-candidates`);
  await call("POST", `${path}/exhibition-brackets`, { athlete_ids: champions.map((champion) => champion.id) });
}

export async function seedDemoData(call, now, announce = () => {}) {
  const clubIds = [];
  for (const name of CLUB_NAMES) clubIds.push((await call("POST", "/api/v1/clubs", { name })).id);
  const usedCis = new Set();
  for (const demo of DEMO_TOURNAMENTS) {
    await seedTournament(call, demo, now, clubIds, usedCis);
    announce(demo.name);
  }
}
