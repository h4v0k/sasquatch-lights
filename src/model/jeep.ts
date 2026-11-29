import { packetsFor } from '../protocol';
import { driverFor, fullDrive, type Assigned, type Job } from '../engine/packets';
import type { RegionRules } from '../rules';
import { rgbOf } from './colors';
import { isPoliceColor, snapOffPolice, type Zone } from './modes';

/**
 * havok's 2016 Jeep Wrangler JKU (added 2026-11-29). Two kinds of lights:
 * - Underglow: Auxbeam 8-pod RGB rock lights, Cool Motor app (confirmed 2026-11-29). Protocol not public:
 *   capture needed, then a driver in src/protocol/.
 * - Switch panel: Auxbeam AC-1200 (12 buttons, Bluetooth, "Switch panel" app). Protocol not public: capture
 *   needed. Runs the V-MAX 7" cubes, the XP-Ultra 3" ditch pods, the alley lights, and a white/amber mode
 *   button (single press). Button-to-channel map comes from havok; until then channels are null.
 * - Road lock never touches panel lights (havok does rescue work with the Jeep and needs to see).
 */
export type VehicleId = 'mustang' | 'jeep';
export const VEHICLE_LABEL: Record<VehicleId, string> = { mustang: 'Mustang', jeep: 'Jeep' };

/**
 * One panel button. `toggle` stays on/off; `tap` is a single press (the white/amber mode button);
 * `hold` is pressed only while held (for a horn, so it can never be left on).
 */
export type ButtonKind = 'toggle' | 'tap' | 'hold';
/** Which preview lamp a button lights, if any. */
export type JeepLamp = 'front7' | 'ditch' | 'alley';
export type PanelButton = {
  id: string; label: string; kind: ButtonKind; on: boolean;
  /** AC-1200 channel 1–12, once havok maps the buttons. */
  channel: number | null;
  lamp?: JeepLamp;
};
export type JeepState = {
  under: Zone;
  buttons: PanelButton[];
  /** Best guess at the pods' color after mode taps. Can drift if the mode is changed on the panel itself. */
  amber: boolean;
};

export const JEEP_DEFAULT: JeepState = {
  under: { on: true, color: 'olive', custom: [255, 122, 0], brightness: 80 },
  buttons: [
    { id: 'front7', label: '7" cube lights', kind: 'toggle', on: false, channel: null, lamp: 'front7' },
    { id: 'ditch', label: 'Ditch lights', kind: 'toggle', on: false, channel: null, lamp: 'ditch' },
    { id: 'alley', label: 'Alley lights', kind: 'toggle', on: false, channel: null, lamp: 'alley' },
    { id: 'mode', label: 'White / amber', kind: 'tap', on: false, channel: null },
  ],
  amber: false,
};

/** Saved Jeep state from an older build (with `switches`) or missing: start from the defaults, keep the underglow. */
export function migrateJeep(j: unknown): JeepState {
  const o = (j ?? {}) as Partial<JeepState>;
  return { ...JEEP_DEFAULT, ...(o.under ? { under: o.under } : {}), ...(Array.isArray(o.buttons) ? { buttons: o.buttons, amber: !!o.amber } : {}) };
}

/** Applies a press: toggles flip, taps flip the white/amber guess, holds follow the finger. */
export function pressButton(j: JeepState, id: string, down?: boolean): JeepState {
  const b = j.buttons.find((x) => x.id === id);
  if (!b) return j;
  if (b.kind === 'tap') return { ...j, amber: !j.amber };
  const on = b.kind === 'hold' ? !!down : down ?? !b.on;
  return { ...j, buttons: j.buttons.map((x) => (x.id === id ? { ...x, on } : x)) };
}

/** The switch panel has no driver yet, so its switches are saved but not sent anywhere. */
export const JEEP_PANEL_CONNECTED = false;

/**
 * What the Jeep lights should show. The underglow is front-visible like the Mustang's, so red and blue are
 * always kept off it; with the Road lock on it also follows the region's underglow rule. Switch-panel lights
 * are never touched by the lock (rescue work; havok's call, 2026-11-29).
 */
export function jeepEffective(j: JeepState, rules: RegionRules | null): JeepState {
  let under = j.under;
  const rgb = rgbOf(under.color, under.custom);
  if (isPoliceColor(rgb)) under = { ...under, color: rules ? 'custom' : 'white', custom: rules ? snapOffPolice(rgb) : under.custom };
  if (rules) {
    const r = rules.zones.under;
    under = r.allowed ? { ...under, brightness: Math.min(under.brightness, r.maxBrightness) } : { ...under, on: false };
  }
  return { ...j, under };
}

/** Pure: packets for the Jeep's assigned controllers (underglow only until the panel has a driver). */
export function jeepJobs(j: JeepState, devices: Assigned[]): Job[] {
  return devices
    .filter((a) => a.vehicle === 'jeep' && a.zone === 'under')
    .map((a) => {
      const driver = driverFor(a);
      return { deviceId: a.deviceId, driver, packets: packetsFor(driver, { on: j.under.on, rgb: fullDrive(rgbOf(j.under.color, j.under.custom)), brightness: j.under.brightness }) };
    });
}
