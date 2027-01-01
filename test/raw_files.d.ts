declare module "*.jsonc?raw" {
  const content: string;
  export default content;
}

declare module "*/seed_demo.mjs" {
  export function seedDemoData(call: (method: string, path: string, body?: object) => Promise<unknown>, now: number): Promise<void>;
}
