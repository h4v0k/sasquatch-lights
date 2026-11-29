import { packetsFor } from '../protocol';
import { driverFor, fullDrive, type Assigned, type Job } from '../engine/packets';
import type { RegionRules } from '../rules';
import { rgbOf } from './colors';
import { isPoliceColor, snapOffPolice, type Zone } from './modes';

/**
 * havok's 2016 Jeep Wrangler JKU (added 2026-11-29). Two kinds of lights:
 * - Underglow: Auxbeam RGB rock lights. Older Auxbeam kits pair with HappyLighting (Triones driver, already
 *   in the app); newer ones use the Cool Motor app (protocol unknown). Confirm by scanning after install.
 * - Switch panel: Auxbeam wireless panel running the front 7" lights and the alley lights. On/off only.
 *   Protocol unknown (the Bluetooth AR-800 panel's protocol isn't public); designed ahead, no driver yet.
 */
export type VehicleId = 'mustang' | 'jeep';
export const VEHICLE_LABEL: Record<VehicleId, string> = { mustang: 'Mustang', jeep: 'Jeep' };

export type JeepSwitch = { id: string; label: string; on: boolean; /** Panel channel, once the panel is mapped. */ channel: number | null };
export type JeepState = { under: Zone; switches: JeepSwitch[] };

export const JEEP_DEFAULT: JeepState = {
  under: { on: true, color: 'olive', custom: [255, 122, 0], brightness: 80 },
  switches: [
    { id: 'front7', label: 'Front 7" lights', on: false, channel: null },
    { id: 'alley', label: 'Alley lights', on: false, channel: null },
  ],
};

/** The switch panel has no driver yet, so its switches are saved but not sent anywhere. */
export const JEEP_PANEL_CONNECTED = false;

/**
 * What the Jeep lights should show. The underglow is front-visible like the Mustang's, so red and blue are
 * always kept off it; with the Road lock on it also follows the region's underglow rule. Switch-panel lights
 * are left as set (white aux lights; see docs/ROAD-LOCK.md for the on-road caveat).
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
