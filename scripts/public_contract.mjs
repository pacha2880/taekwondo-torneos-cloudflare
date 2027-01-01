import { readFileSync, writeFileSync } from "node:fs";

const { VERSION = "local", WRANGLER_COMMAND } = process.env;
const onlyGeneratesTypes = WRANGLER_COMMAND === "types";
const contract = JSON.parse(readFileSync("contract/openapi.json", "utf8"));
contract.info.version = VERSION;
if (!onlyGeneratesTypes) writeFileSync("public/openapi.json", JSON.stringify(contract));
