const prefixes: Record<string, string> = { р: "p", в: "b", с: "c", у: "u" };
const fullCode = /(?<![\p{L}\p{N}])[pbcuрвсу]\s*[0-9](?:\s*[0-9a-f]){3}(?![\p{L}\p{N}])/giu;
const shortCode = /^([pbcuрвсу])\s*([0-9][0-9a-f]{0,2})$/i;

export function normalizeText(value: string) {
  return value.toLowerCase().replace(/ё/g, "е").replace(/ë/g, "e").replace(/\s+/g, " ").trim();
}

function normalizeCode(value: string) {
  const compact = value.toLowerCase().replace(/\s/g, "");
  return (prefixes[compact[0]] ?? compact[0]) + compact.slice(1);
}

export function parseDiagnosticQuery(value: string) {
  const codes: string[] = [];
  const normalized = value.toLowerCase().replace(fullCode, match => {
    const code = normalizeCode(match);
    codes.push(code);
    return code;
  });
  const partial = normalized.trim().match(shortCode);
  return { codes, text: normalizeText(partial ? normalizeCode(partial[0]) : normalized) };
}

export const psaSearchAliases = ["peugeot", "citroen", "citroën", "пежо", "ситроен"];

const symptomAliases: Record<string, string> = {
  "no-start": "не заводится двигатель машина автомобиль не запускается не могу завести",
  "hard-start": "плохо заводится трудно завести",
  "rough-engine": "двигатель троит трясется работает неровно",
  "stall": "глохнет двигатель",
  "loss-power": "не тянет потеря тяги",
};

export function symptomKeywords(id: string) {
  return symptomAliases[id] ?? "";
}
