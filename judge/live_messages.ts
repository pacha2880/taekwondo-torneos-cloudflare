import type { LiveMessage } from "../cases/scene";
import { firstDifference } from "./differences";

export type Message = LiveMessage | string;

const LONGEST_WAIT_MILLISECONDS = 3000;
const TIME_FOR_ONE_MESSAGE_TOO_MANY_MILLISECONDS = 10;
const EVENT = /^event: (\w+)\ndata: (.*)$/;

const [realSetTimeout, realClearTimeout] = [setTimeout, clearTimeout];

function readBlock(block: string): Message {
  const [, event, data] = EVENT.exec(block) ?? [];
  return event && data ? ({ event, data: JSON.parse(data) } as LiveMessage) : block;
}

export class LiveMessages {
  text = "";
  isClosed = false;
  #taken = 0;
  #reader: ReadableStreamDefaultReader<Uint8Array>;
  #arrived = () => {};
  #isStopped = false;
  #failure: unknown = null;

  constructor(response: Response) {
    this.#reader = response.body!.getReader();
    this.#read().catch((error: unknown) => {
      if (!this.#isStopped) this.#failure = error;
      this.#arrived();
    });
  }

  async #read() {
    const decoder = new TextDecoder();
    for (let part = await this.#reader.read(); !part.done; part = await this.#reader.read()) {
      this.text += decoder.decode(part.value, { stream: true });
      this.#arrived();
    }
    this.isClosed = true;
    this.#arrived();
  }

  #complete = () => this.text.split("\n\n").slice(0, -1);

  async #waitFor(isReady: () => boolean, milliseconds: number) {
    await this.#waitUntilReady(() => this.#failure !== null || isReady(), milliseconds);
    if (this.#failure) throw new Error(`el stream se cortó: ${this.#failure}`);
  }

  async #waitUntilReady(isReady: () => boolean, milliseconds: number) {
    if (isReady()) return;
    await new Promise<void>((resolve) => {
      const limit = realSetTimeout(resolve, milliseconds);
      this.#arrived = () => {
        if (!isReady()) return;
        realClearTimeout(limit);
        resolve();
      };
    });
    this.#arrived = () => {};
  }

  async take(count: number) {
    await this.#waitFor(() => this.isClosed || this.#complete().length >= this.#taken + count, LONGEST_WAIT_MILLISECONDS);
    const taken = this.#complete().slice(this.#taken, this.#taken + count);
    this.#taken += taken.length;
    return taken.map(readBlock);
  }

  async takeAll(expected: number) {
    const messages = await this.take(expected);
    await this.#waitFor(() => false, TIME_FOR_ONE_MESSAGE_TOO_MANY_MILLISECONDS);
    return [...messages, ...(await this.take(this.#complete().length - this.#taken))];
  }

  waitUntilClosed = () => this.#waitFor(() => this.isClosed, LONGEST_WAIT_MILLISECONDS);

  stop() {
    this.#isStopped = true;
    return this.#reader.cancel();
  }
}

export class WatchedStream {
  #messages: LiveMessages | null = null;

  open(response: Response) {
    this.#messages = new LiveMessages(response);
  }

  async check(expected: Message[]) {
    if (!this.#messages) return;
    const difference = firstDifference(expected, await this.#messages.take(expected.length), "lo que llega por el stream abierto");
    if (difference) throw new Error(difference);
  }

  async stop() {
    const extra = await this.#messages?.takeAll(0);
    await this.#messages?.stop();
    this.#messages = null;
    if (extra?.length) throw new Error(`por el stream abierto llegó de más: ${JSON.stringify(extra).slice(0, 300)}`);
  }
}
