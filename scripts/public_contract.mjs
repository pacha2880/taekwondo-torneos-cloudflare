import { readFileSync, writeFileSync } from "node:fs";

const { VERSION = "local" } = process.env;
const contract = JSON.parse(readFileSync("contract/openapi.json", "utf8"));
contract.info.version = VERSION;
writeFileSync("public/openapi.json", JSON.stringify(contract));
