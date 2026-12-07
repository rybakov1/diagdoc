import { makeCodes, type DiagnosticMake } from "./make-codes";

type VehicleGuide = {
  make: DiagnosticMake;
  slug: string;
  model: string;
  summary: string;
  updatedAt: string;
  codeNotes: { code: string; note: string }[];
};

export const vehicleGuides: VehicleGuide[] = [
  { make: "chevrolet", slug: "cruze", model: "Cruze", updatedAt: "2026-12-07", summary: "Как меняются проверки впуска и наддува между Cruze 1.4 Turbo LUJ/LUV и вторым поколением LE2.", codeNotes: [
    { code: "P0171", note: "При свисте и неровной работе на LUJ начните с локализации подсоса и проверки регулятора вентиляции картера." },
    { code: "P0299", note: "На LUJ/LUV различайте утечки тракта, проблему перепускного клапана и недостаточный преднатяг wastegate." },
    { code: "P1101", note: "На втором поколении с LE2 GM предлагает проверить кронштейн и уплотнение фильтрующего элемента." },
  ] },
  { make: "ford", slug: "escape", model: "Escape", updatedAt: "2026-12-07", summary: "Как связать затруднённый запуск после заправки, коды EVAP и пропуски на 1.5 EcoBoost с подходящим бюллетенем.", codeNotes: [
    { code: "P1450", note: "На раннем Escape 2013 с симптомом сразу после заправки Ford проверяет сценарий клапана продувки. Важна дата сборки." },
    { code: "P144C", note: "На части Escape 2017–2019 проверяются быстросъёмные соединения паровых линий. Для ранних машин порядок отличается." },
    { code: "P0316", note: "На определённых 1.5 EcoBoost сочетание пропусков с падением уровня охлаждающей жидкости направляет проверку в систему охлаждения." },
  ] },
  { make: "nissan", slug: "sentra-b17", model: "Sentra B17", updatedAt: "2026-12-07", summary: "Проверки Sentra B17 при P0101 двигателя MRA8DE, P0746 вариатора RE0F11A и B00A0-00 системы SRS.", codeNotes: [
    { code: "P0101", note: "На атмосферном MRA8DE порядок зависит от года. Бюллетень предполагает Check Engine без жалоб на тягу и езду." },
    { code: "P0746", note: "При кодах давления и вибрации считайте TCM и подтвердите RE0F11A. Это отдельная проверка от кода впуска." },
    { code: "B00A0", note: "Для B17 2013–2019 у Nissan есть сценарий на случай, когда с B00A0-00 сервис не может завершить настройку нулевой точки OCS." },
  ] },
  { make: "mazda", slug: "cx-5", model: "CX-5", updatedAt: "2026-12-07", summary: "Два случая из бюллетеней Mazda CX-5. Медленный прогрев с P0126:00 и предупреждение SRS с B00A0:09 после холодного запуска.", codeNotes: [
    { code: "P0126", note: "Для части CX-5 2018–2025 сервис сверяет VIN по таблице Mazda. Признаки включают медленный прогрев, слабый отопитель и колебания температуры. При P2B61:00 нужно идти по отдельной процедуре." },
    { code: "B00A0", note: "Случай B00A0:09 касается части CX-5 2017–2020 модельных годов для США. Сверьте полный код и VIN, особенно если лампа SRS загорелась после холодного запуска." },
  ] },
  { make: "kia", slug: "sportage-ql", model: "Sportage QL", updatedAt: "2026-12-07", summary: "Как применить бюллетень Kia к P1326 на Sportage QL 2019 с 2.4 GDI или 2.0 T-GDI.", codeNotes: [
    { code: "P1326", note: "Сверьте VIN и установку KSDS. Для подходящей машины сервис начинает с предусмотренной Kia проверки шатунных вкладышей. Сценарий рассчитан на конкретные версии североамериканского рынка." },
  ] },
  { make: "buick", slug: "envision", model: "Envision", updatedAt: "2026-12-07", summary: "Что означает сочетание кодов датчиков колёс и отключения стабилизации на Envision 2016.", codeNotes: [
    { code: "C0035", note: "Проверьте, собран ли автомобиль между 1 февраля и 1 мая 2016 для Северной Америки или Китая. Код U0415 может сопровождать ошибку скорости колеса. Первичный поиск начинается в модуле ABS." },
  ] },
  { make: "honda", slug: "pilot", model: "Pilot", updatedAt: "2026-12-07", summary: "Связь P0420 и P0430 с пропусками и отклонением смеси на части Pilot 2016–2017.", codeNotes: [
    { code: "P0420", note: "Для применимых по VIN машин Honda проверяет сочетания кодов катализатора, смеси и пропусков. В бюллетене задний ряд соответствует Bank 1, передний — Bank 2." },
  ] },
  { make: "subaru", slug: "forester", model: "Forester", updatedAt: "2026-12-07", summary: "Проверка фаз AVCS на атмосферном Forester с двигателем FB.", codeNotes: [
    { code: "P0011", note: "Subaru рассматривает загрязнение клапана управления маслом или фазорегулятора. Сверьте рынок, двигатель и производственную границу, затем сохраните коды обоих рядов." },
  ] },
];

export const vehiclePath = (vehicle: VehicleGuide) => `/brands/${vehicle.make}/${vehicle.slug}/`;
export function vehicleCases(vehicle: VehicleGuide) {
  return vehicle.codeNotes.flatMap(({ code, note }) => {
    const item = makeCodes.find(entry => entry.make === vehicle.make && entry.code === code);
    return item ? [{ item, note }] : [];
  });
}
