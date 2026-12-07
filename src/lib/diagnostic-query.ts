const lookalikes: Record<string, string> = { р: "p", в: "b", с: "c", у: "u", а: "a", е: "e" };
const fullCode = /(?<![\p{L}\p{N}])[pbcuрвсу][\s-]*[0-9](?:[\s-]*[0-9a-fавсе]){3}(?![\p{L}\p{N}])(?:[:-][0-9a-fавсе]{2}(?![\p{L}\p{N}]))?/giu;
const shortCode = /^[pbcuрвсу](?:[\s-]*[0-9](?:[\s-]*[0-9a-fавсе]){0,2})?$/i;
const digitsOnly = /^(?:(?:код(?: ошибки)?|ошибка|dtc)\s+)?([0-9][0-9a-fавсе]{3})$/i;

export function normalizeText(value: string) {
  return value.toLowerCase().replace(/ё/g, "е").replace(/ë/g, "e").replace(/\s+/g, " ").trim();
}

function normalizeCode(value: string) {
  return value.toLowerCase().replace(/[\s-]/g, "").replace(/[рвсуaае]/g, char => lookalikes[char] ?? char);
}

export function parseDiagnosticQuery(value: string) {
  const codes: string[] = [];
  const normalized = value.toLowerCase().replace(fullCode, match => {
    const code = normalizeCode(match).slice(0, 5);
    codes.push(code);
    return code;
  });
  const partial = normalized.trim().match(shortCode);
  const digits = normalizeText(normalized).match(digitsOnly)?.[1];
  if (digits) {
    const tail = normalizeCode(digits);
    return { codes: ["p", "b", "c", "u"].map(prefix => prefix + tail), text: tail };
  }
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
