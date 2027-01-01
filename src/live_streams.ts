import { type LiveBoard, type LiveBoards, showBoard } from "./live_boards";

type Photo = ReturnType<typeof showBoard>;

const MILLISECONDS_BEFORE_RECONNECTING = 3000;
const LONGEST_SILENCE_MILLISECONDS = 15_000;
const LONGEST_CONNECTION_MILLISECONDS = 30 * 60_000;
const PING = ": ping\n\n";

const eventOf = (name: "snapshot" | "area", data: object) => `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`;

const withoutMatches = ({ areas, ...tournament }: Photo) => JSON.stringify([tournament, areas.map(({ id, name, color }) => [id, name, color])]);

function describeChanges(before: Photo, after: Photo) {
  if (before === after) return "";
  if (withoutMatches(before) !== withoutMatches(after)) return eventOf("snapshot", after);
  return after.areas
    .filter((area, position) => JSON.stringify(area) !== JSON.stringify(before.areas[position]))
    .map((area) => eventOf("area", area))
    .join("");
}

function describingOnce(after: Photo) {
  const described = new Map<Photo, string>();
  return (before: Photo) => {
    const changes = described.get(before) ?? describeChanges(before, after);
    described.set(before, changes);
    return changes;
  };
}

class Viewer {
  readonly body: ReadableStream<Uint8Array>;
  #controller!: ReadableStreamDefaultController<Uint8Array>;
  #seen: Photo;
  #latest: Photo;
  #nextPing: ReturnType<typeof setTimeout> | undefined;
  readonly #end: ReturnType<typeof setTimeout>;

  constructor(
    readonly tournamentId: number,
    photo: Photo,
    readonly leave: (viewer: Viewer) => void,
  ) {
    this.#seen = photo;
    this.#latest = photo;
    this.body = new ReadableStream<Uint8Array>({
      start: (controller) => {
        this.#controller = controller;
      },
      pull: () => this.show(this.#latest, (seen) => describeChanges(seen, this.#latest)),
      cancel: () => this.#stop(),
    });
    this.#end = setTimeout(() => this.close(), LONGEST_CONNECTION_MILLISECONDS);
    this.#send(`retry: ${MILLISECONDS_BEFORE_RECONNECTING}\n\n${eventOf("snapshot", photo)}`);
  }

  #hasReadEverything = () => this.#controller.desiredSize! > 0;

  #send(text: string) {
    if (this.#hasReadEverything()) this.#controller.enqueue(new TextEncoder().encode(text));
    clearTimeout(this.#nextPing);
    this.#nextPing = setTimeout(() => this.#send(PING), LONGEST_SILENCE_MILLISECONDS);
  }

  show(photo: Photo, describe: (seen: Photo) => string) {
    this.#latest = photo;
    if (!this.#hasReadEverything()) return;
    const changes = describe(this.#seen);
    this.#seen = photo;
    if (changes) this.#send(changes);
  }

  #stop() {
    clearTimeout(this.#nextPing);
    clearTimeout(this.#end);
    this.leave(this);
  }

  close() {
    this.#stop();
    this.#controller.close();
  }
}

export class LiveStreams {
  readonly #liveBoards: LiveBoards;
  readonly #viewers = new Set<Viewer>();
  #changesWhenAnnounced = 0;

  constructor(liveBoards: LiveBoards) {
    this.#liveBoards = liveBoards;
  }

  open(board: LiveBoard) {
    const viewer = new Viewer(board.tournament.id, showBoard(board), (gone) => this.#viewers.delete(gone));
    this.#viewers.add(viewer);
    return viewer.body;
  }

  announceChanges() {
    if (!this.#viewers.size) return;
    const changes = this.#liveBoards.countChanges();
    if (changes === this.#changesWhenAnnounced) return;
    this.#changesWhenAnnounced = changes;
    for (const [tournamentId, viewers] of Map.groupBy(this.#viewers, (viewer) => viewer.tournamentId)) {
      const photo = showBoard(this.#liveBoards.find(tournamentId));
      const describe = describingOnce(photo);
      for (const viewer of viewers) viewer.show(photo, describe);
    }
  }

  close() {
    for (const viewer of this.#viewers) viewer.close();
  }

  announceChangesOrClose(report: (error: Error) => void) {
    try {
      this.announceChanges();
    } catch (error) {
      report(error as Error);
      this.close();
    }
  }
}
