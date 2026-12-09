import type { CodeItem } from "../demo-content";
import { airIntakeGuides } from "./air-intake";
import { coolingGuides } from "./cooling";
import { crankCamKnockGuides } from "./crank-cam-knock";
import { electricalEcuGuides } from "./electrical-ecu";
import { evapOilGuides } from "./evap-oil";
import { idleThrottleBoostGuides } from "./idle-throttle-boost";
import { misfireMixtureGuides } from "./misfire-mixture";
import { oxygenSensorGuides } from "./oxygen-sensors";
import { transmissionNetworkGuides } from "./transmission-network";
import type { CodeGuide, DiagnosticAdvice } from "./shared";

const guides: CodeGuide[] = [
  ...misfireMixtureGuides, ...crankCamKnockGuides, ...airIntakeGuides, ...coolingGuides, ...oxygenSensorGuides,
  ...idleThrottleBoostGuides, ...electricalEcuGuides, ...transmissionNetworkGuides, ...evapOilGuides,
];

export const guideCodes: CodeItem[] = guides.map(({ advice: _advice, ...item }) => item);
export const guideAdvice: Record<string, DiagnosticAdvice> = Object.fromEntries(guides.map(guide => [guide.code, guide.advice]));
