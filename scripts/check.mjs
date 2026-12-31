import { spawn } from "node:child_process";
import { availableParallelism } from "node:os";
import { stripVTControlCharacters } from "node:util";

const JUDGE_PARTS = 4;
const judgeParts = Array.from({ length: JUDGE_PARTS }, (_, index) => ["judge", `--part=${index + 1}/${JUDGE_PARTS}`]);
const judge = process.argv.includes("--smoke") ? [["judge", "--smoke"]] : judgeParts;
const waiting = [["docs"], ["types"], ...judge, ["cases"], ["test"]];
const failed = [];

function run([script, ...options]) {
  const command = ["npm", "run", script, ...(options.length ? ["--", ...options] : [])].join(" ");
  console.log(`Empieza: ${command}`);
  const start = performance.now();
  return new Promise((resolve) => {
    const output = [];
    const child = spawn(command, { shell: true, stdio: ["ignore", "pipe", "pipe"] });
    child.stdout.on("data", (chunk) => output.push(chunk));
    child.stderr.on("data", (chunk) => output.push(chunk));
    child.on("error", (error) => output.push(Buffer.from(String(error))));
    child.on("close", (status) => {
      const seconds = Math.round((performance.now() - start) / 1000);
      console.log(`${stripVTControlCharacters(Buffer.concat(output).toString())}\n${status === 0 ? "Bien" : "FALLA"}: ${command}, ${seconds} s\n`);
      if (status !== 0) failed.push(command);
      resolve();
    });
  });
}

async function runWaiting() {
  while (waiting.length && !failed.length) await run(waiting.shift());
}

await Promise.all(Array.from({ length: availableParallelism() }, runWaiting));
console.log(failed.length ? `Falla: ${failed.join(", ")}. Sin correr: ${waiting.length}.` : "Todo en verde.");
process.exit(failed.length ? 1 : 0);
