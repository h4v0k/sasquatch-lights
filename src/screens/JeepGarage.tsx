import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { colorName, screenHex } from '../model/colors';
import { JEEP_PANEL_CONNECTED, type JeepState } from '../model/jeep';
import { activeRules, selectJeep, useStore } from '../store';
import { ColorPicker } from '../ui/ColorPicker';
import { ScrollLock } from '../ui/ColorWheel';
import { Dot, Icon, Notice, Section, Toggle } from '../ui/parts';
import { Slider } from '../ui/Slider';
import { C, S, T } from '../ui/theme';

/**
 * Placeholder preview until there's a photo of the Jeep to cut out (like the Mustang's layers):
 * a black stage with the underglow pooled on the ground and the switch-panel lights as lamps.
 */
function JeepPreview({ j }: { j: JeepState }) {
  const glow = j.under.on ? screenHex(j.under.color, j.under.custom) : null;
  const lvl = 0.35 + 0.65 * (j.under.brightness / 100);
  const lit = (id: string) => j.switches.find((x) => x.id === id)?.on;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Jeep preview. Underglow ${j.under.on ? colorName(j.under.color) : 'off'}. ${j.switches.map((x) => `${x.label} ${x.on ? 'on' : 'off'}`).join('. ')}`}
      style={{ borderRadius: 18, overflow: 'hidden', backgroundColor: '#000', aspectRatio: 1.5, alignItems: 'center', justifyContent: 'center' }}
    >
      {glow ? (
        <View style={{ position: 'absolute', bottom: '14%', left: '8%', right: '8%', height: '16%', borderRadius: 999, backgroundColor: glow, opacity: 0.35 * lvl }} />
      ) : null}
      {glow ? (
        <View style={{ position: 'absolute', bottom: '19%', left: '18%', right: '18%', height: '6%', borderRadius: 999, backgroundColor: glow, opacity: 0.8 * lvl }} />
      ) : null}
      <View style={{ alignItems: 'center' }}>
        <Icon name="car-sport-outline" size={120} color="#3A3F45" />
      </View>
      {lit('front7') ? <View style={{ position: 'absolute', top: '44%', right: '20%', width: 26, height: 26, borderRadius: 13, backgroundColor: '#FFFFFF', opacity: 0.9 }} /> : null}
      {lit('alley') ? <View style={{ position: 'absolute', top: '26%', left: '30%', right: '30%', height: 8, borderRadius: 4, backgroundColor: '#FFFFFF', opacity: 0.85 }} /> : null}
      <Text style={[T.small, { position: 'absolute', bottom: S.sm, color: '#6B7178' }]}>Preview stand-in until we have a Jeep photo</Text>
    </View>
  );
}

/** The Jeep: underglow (color + brightness) and the switch-panel lights (on/off). */
export function JeepGarage() {
  const s = useStore();
  const [scrollLocked, setScrollLocked] = useState(false);
  const [openUnder, setOpenUnder] = useState(false);
  const eff = selectJeep(s);
  const rules = activeRules(s);
  const u = eff.under;
  const maxBri = rules?.zones.under.maxBrightness ?? 100;
  const hasUnderCtl = s.devices.some((d) => d.vehicle === 'jeep');

  return (
    <ScrollLock.Provider value={setScrollLocked}>
    <ScrollView scrollEnabled={!scrollLocked} contentContainerStyle={{ padding: S.lg, gap: S.xl, paddingBottom: S.xxl }}>
      <JeepPreview j={eff} />

      <Section title="Underglow" hint={hasUnderCtl ? undefined : 'Auxbeam controller not added yet. Settings save now and go to the lights once it is added in Setup.'}>
        <View style={T.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Pressable
              onPress={() => setOpenUnder(!openUnder)}
              accessibilityRole="button"
              accessibilityState={{ expanded: openUnder }}
              accessibilityLabel={`Jeep underglow, ${u.on ? colorName(u.color) : 'off'}. ${openUnder ? 'Hide' : 'Edit'} color and brightness`}
              style={({ pressed }) => [{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: S.md, paddingVertical: S.md, paddingLeft: S.lg, minHeight: 64 }, pressed && { opacity: 0.7 }]}
            >
              <Dot color={u.on ? screenHex(u.color, u.custom) : null} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={T.strong}>Underglow</Text>
                <Text style={T.sub}>{u.on ? `${colorName(u.color)} · ${u.brightness}%` : 'Off'}</Text>
              </View>
              <Icon name={openUnder ? 'chevron-up' : 'chevron-down'} color={C.muted} size={18} />
            </Pressable>
            <View style={{ paddingRight: S.sm }}>
              <Toggle value={u.on} label="Jeep underglow power" onChange={(on) => s.editJeepUnder({ on })} />
            </View>
          </View>
          {openUnder ? (
            <View style={{ padding: S.lg, paddingTop: 0, gap: S.lg }}>
              {rules ? <Notice text="Road lock is on: red and blue are held back until you park." /> : null}
              <View style={{ gap: S.xs }}>
                <Text style={T.sub}>Brightness {u.brightness}%</Text>
                <Slider
                  minimumValue={5}
                  maximumValue={Math.max(5, maxBri)}
                  step={5}
                  value={Math.max(5, Math.min(s.jeep.under.brightness, maxBri))}
                  disabled={!u.on}
                  onSlidingComplete={(v) => s.editJeepUnder({ brightness: Math.round(v) })}
                  accessibilityLabel="Jeep underglow brightness"
                />
              </View>
              <ColorPicker
                wheelOpen
                value={s.jeep.under.color}
                custom={s.jeep.under.custom}
                blockPolice
                onPick={(color, custom) => s.editJeepUnder(custom ? { color, custom } : { color })}
              />
            </View>
          ) : null}
        </View>
      </Section>

      <Section title="Switch panel" hint={JEEP_PANEL_CONNECTED ? undefined : 'Not connected to the Auxbeam panel yet. Switches save here; the panel keeps working on its own until we map its signals.'}>
        <View style={T.card}>
          {s.jeep.switches.map((x, i) => (
            <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, paddingLeft: S.lg, paddingRight: S.sm, minHeight: 64, borderBottomWidth: i === s.jeep.switches.length - 1 ? 0 : 1, borderBottomColor: C.line }}>
              <Icon name={x.on ? 'flashlight' : 'flashlight-outline'} color={x.on ? C.accent : C.muted} />
              <Text style={[T.strong, { flex: 1 }]}>{x.label}</Text>
              <Toggle value={x.on} label={`${x.label} power`} onChange={(on) => s.setJeepSwitch(x.id, on)} />
            </View>
          ))}
        </View>
      </Section>
    </ScrollView>
    </ScrollLock.Provider>
  );
}
