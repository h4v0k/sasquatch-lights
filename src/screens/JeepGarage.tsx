import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { colorName, screenHex } from '../model/colors';
import { JEEP_PANEL_CONNECTED, type PanelButton } from '../model/jeep';
import { activeRules, selectJeep, useStore } from '../store';
import { ColorPicker } from '../ui/ColorPicker';
import { ScrollLock } from '../ui/ColorWheel';
import { Btn, Dot, Icon, Notice, Section, Toggle } from '../ui/parts';
import { Slider } from '../ui/Slider';
import { C, S, T } from '../ui/theme';

/** One panel button row: a switch for toggles, a tap button for the mode button, press-and-hold for holds. */
function ButtonRow({ b, amber, last, press }: { b: PanelButton; amber: boolean; last: boolean; press: (down?: boolean) => void }) {
  const sub = b.channel ? `Panel button ${b.channel}` : 'Panel button not mapped yet';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, paddingLeft: S.lg, paddingRight: S.sm, paddingVertical: S.sm, minHeight: 64, borderBottomWidth: last ? 0 : 1, borderBottomColor: C.line }}>
      <Icon name={b.kind === 'tap' ? 'swap-horizontal' : b.on ? 'flashlight' : 'flashlight-outline'} color={b.on ? C.accent : C.muted} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={T.strong}>{b.label}</Text>
        <Text style={T.sub}>{b.kind === 'tap' ? `Now ${amber ? 'amber' : 'white'} · ${sub}` : sub}</Text>
      </View>
      {b.kind === 'toggle' ? (
        <Toggle value={b.on} label={`${b.label} power`} onChange={(on) => press(on)} />
      ) : b.kind === 'tap' ? (
        <Btn label={amber ? 'To white' : 'To amber'} onPress={() => press()} a11y={`${b.label}: switch to ${amber ? 'white' : 'amber'}`} />
      ) : (
        <Pressable
          onPressIn={() => press(true)}
          onPressOut={() => press(false)}
          accessibilityRole="button"
          accessibilityLabel={`${b.label}, press and hold`}
          style={({ pressed }) => ({ minWidth: 88, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? C.accent : C.surface2 })}
        >
          <Text style={[T.strong, { fontSize: 16 }]}>Hold</Text>
        </Pressable>
      )}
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

      <Section title="Switch panel" hint={JEEP_PANEL_CONNECTED ? 'Road lock never limits these.' : 'Not connected to the AC-1200 yet. Buttons save here; the panel and its remote keep working on their own until we map its signals. Road lock never limits these.'}>
        <View style={T.card}>
          {s.jeep.buttons.map((b, i) => (
            <ButtonRow key={b.id} b={b} amber={s.jeep.amber} last={i === s.jeep.buttons.length - 1} press={(down) => s.pressJeepButton(b.id, down)} />
          ))}
        </View>
      </Section>
    </ScrollView>
    </ScrollLock.Provider>
  );
}
