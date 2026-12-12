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
import { legacyFuelPressureGuides } from "./legacy-fuel-pressure";
import { legacyFuelSupplyGuides } from "./legacy-fuel-supply";
import { legacyThermalGuides } from "./legacy-thermal";
import { legacyEvapGuides } from "./legacy-evap";
import { legacyIntakeBoostGuides } from "./legacy-intake-boost";
import { legacyControlGuides } from "./legacy-control";
import { legacyNetworkChassisGuides } from "./legacy-network-chassis";
import { legacyElectricalGuides } from "./legacy-electrical";
import { legacyAirExhaustGuides } from "./legacy-air-exhaust";
import { legacyColdStartBrakeGuides } from "./legacy-cold-start-brakes";
import { legacyNetworkModulesGuides } from "./legacy-network-modules";
import { legacyTransmissionRangeGuides } from "./legacy-transmission-range";
import { legacyTransmissionControlsGuides } from "./legacy-transmission-controls";
import { legacyOxygenMixtureGuides } from "./legacy-oxygen-mixture";
import type { CodeGuide, DiagnosticAdvice } from "./shared";

const guides: CodeGuide[] = [
  ...misfireMixtureGuides, ...crankCamKnockGuides, ...airIntakeGuides, ...coolingGuides, ...oxygenSensorGuides,
  ...idleThrottleBoostGuides, ...electricalEcuGuides, ...transmissionNetworkGuides, ...evapOilGuides,
  ...legacyFuelPressureGuides, ...legacyFuelSupplyGuides, ...legacyThermalGuides, ...legacyEvapGuides, ...legacyIntakeBoostGuides,
  ...legacyControlGuides, ...legacyNetworkChassisGuides, ...legacyElectricalGuides, ...legacyAirExhaustGuides,
  ...legacyColdStartBrakeGuides, ...legacyNetworkModulesGuides,
  ...legacyTransmissionRangeGuides, ...legacyTransmissionControlsGuides, ...legacyOxygenMixtureGuides,
];

export const guideCodes: CodeItem[] = guides.map(({ advice: _advice, ...item }) => item);
export const guideAdvice: Record<string, DiagnosticAdvice> = Object.fromEntries(guides.map(guide => [guide.code, guide.advice]));
