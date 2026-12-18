/** Saved views: the list in the sidebar, the "save" dialog, and applying one. */
import { Bookmark, Plus, X } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { uuidv7 } from '@/core/model/id';
import type { SavedView } from '@/core/model/types';
import { activeCalendars, useData } from '@/data/store';
import { useT } from '@/i18n';
import { Button, Dialog, Field, HoverPressable, IconButton, Txt } from '@/ui/primitives';
import { radius, TOUCH, useTheme } from '@/ui/theme';

import { goTo } from '../shell/nav';
import { useUi } from './ui-store';

export function applySavedView(v: SavedView) {
  const data = useData.getState();
  const known = v.calendarIds.filter((id) => data.calendars[id] && !data.calendars[id].deletedAt);
  if (known.length) data.showCalendars(known);
  useUi.getState().setZoom(v.zoom);
  useUi.getState().setView(v.view);
  goTo('calendar');
}

export function SavedViews({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTheme();
  const T = useT();
  const views = useData((s) => s.settings.savedViews);
  return (
    <View style={{ gap: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 6 }}>
        <Txt size="xs" weight="semibold" color="textMuted" style={{ flex: 1, textTransform: 'uppercase', letterSpacing: 0.6 }}>{T('savedViews')}</Txt>
        <IconButton
          icon={Plus}
          size="sm"
          title={T('saveView')}
          onPress={() => {
            onNavigate?.();
            useUi.getState().setSaveView(true);
          }}
        />
      </View>
      {views.map((v) => (
        <View key={v.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
        <HoverPressable
          accessibilityRole="button"
          onPress={() => {
            onNavigate?.();
            applySavedView(v);
          }}
          style={({ hovered }) => [
            { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: TOUCH ? 44 : 32, paddingLeft: 6, borderRadius: radius.md },
            hovered && { backgroundColor: t.surfaceAlt },
          ]}
        >
          <Bookmark size={15} color={t.textMuted} strokeWidth={1.75} />
          <Txt size="sm" numberOfLines={1} style={{ flex: 1 }}>{v.name}</Txt>
        </HoverPressable>
          <IconButton
            icon={X}
            size="sm"
            title={T('deleteView', { name: v.name })}
            onPress={() => useData.getState().updateSettings({ savedViews: views.filter((x) => x.id !== v.id) })}
          />
        </View>
      ))}
    </View>
  );
}

export function SaveViewDialog() {
  const open = useUi((s) => s.saveViewOpen);
  return open ? <SaveViewForm /> : null;
}

function SaveViewForm() {
  const T = useT();
  const [name, setName] = useState('');
  const close = () => useUi.getState().setSaveView(false);
  const save = () => {
    if (!name.trim()) return;
    const { view, zoom, showToast } = useUi.getState();
    const { settings, calendars, updateSettings } = useData.getState();
    const calendarIds = activeCalendars(calendars).filter((c) => c.visible).map((c) => c.id);
    updateSettings({ savedViews: [...settings.savedViews, { id: uuidv7(), name: name.trim(), view, zoom, calendarIds }] });
    close();
    showToast(T('viewSaved'));
  };
  return (
    <Dialog
      visible
      onClose={close}
      title={T('saveView')}
      width={380}
      footer={
        <>
          <Button label={T('cancel')} onPress={close} />
          <Button label={T('save')} variant="primary" disabled={!name.trim()} onPress={save} />
        </>
      }
    >
      <Txt size="sm" color="textMuted">{T('saveViewHint')}</Txt>
      <Field autoFocus value={name} onChangeText={setName} placeholder={T('savedViewName')} maxLength={60} onSubmitEditing={save} />
    </Dialog>
  );
}
