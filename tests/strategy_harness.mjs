// Runs the dashboard strategy outside a browser: {entries, states, usage} as JSON on stdin,
// the generated dashboard on stdout. Usage: node strategy_harness.mjs <strategy.js>
import { readFileSync } from "node:fs";
import vm from "node:vm";

const { entries, states, usage = {} } = JSON.parse(readFileSync(0, "utf8"));
let strategy;
const context = vm.createContext({
  HTMLElement: class {},
  customElements: { define: (_name, cls) => (strategy = cls) },
});
vm.runInContext(readFileSync(process.argv[2], "utf8"), context);

const hass = {
  language: "en",
  states,
  callWS: async ({ type, statistic_id: id }) => {
    if (type === "schreibwerkstatt/entities") return { entries };
    if (id in usage) return { change: usage[id] };
    throw new Error("no recorder");
  },
};
process.stdout.write(JSON.stringify(await strategy.generate({}, hass)));
