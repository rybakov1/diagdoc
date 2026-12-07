export const diagnosticGroups = {
  p: { title: "Коды P", system: "Двигатель и трансмиссия", description: "Двигатель, впрыск, зажигание, выпуск, охлаждение, турбонаддув и трансмиссия." },
  b: { title: "Коды B", system: "Кузовная электроника", description: "Подушки безопасности, ремни, климат, освещение и другие кузовные системы." },
  c: { title: "Коды C", system: "Шасси и тормоза", description: "Антиблокировочная система, стабилизация, подвеска, рулевое управление и датчики колёс." },
  u: { title: "Коды U", system: "Сети и связь", description: "Потеря связи, недостоверные данные блоков, ошибки обмена и конфигурации." },
} as const;

export type DiagnosticGroup = keyof typeof diagnosticGroups;
export const groups = Object.keys(diagnosticGroups) as DiagnosticGroup[];
export const groupPath = (group: DiagnosticGroup) => `/codes/group/${group}/`;
