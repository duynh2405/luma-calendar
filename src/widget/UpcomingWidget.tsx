/**
 * Android home-screen widget: what is coming up, newest data from the app, past items hidden by itself.
 * The function body runs in a separate runtime: it may only use Expo UI components and its props
 * (no constants or helpers from this file).
 */
import { Box, Column, LazyColumn, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, fillMaxWidth, height, openURL, padding, paddingAll, width } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { WidgetItem } from '@/core/widget/items';

export type UpcomingWidgetProps = { title: string; empty: string; items: WidgetItem[] };

const UpcomingWidget = (props: UpcomingWidgetProps, environment: WidgetEnvironment) => {
  'widget';
  const dark = environment.colorScheme === 'dark';
  const text = dark ? '#EDEAE4' : '#26231F';
  const muted = dark ? '#A8A399' : '#6B665D';
  const now = Date.now();
  const items = (props.items || []).filter((i) => i.until > now);
  return (
    <Column modifiers={[fillMaxSize(), background(dark ? '#1A1917' : '#FDFCFA'), cornerRadius(20), paddingAll(14), openURL('lumacalendar://calendar')]}>
      <Text color={dark ? '#9DA8EA' : '#4A5BB5'} style={{ fontSize: 14, fontWeight: 'bold' }}>
        {props.title}
      </Text>
      <Spacer modifiers={[height(6)]} />
      {items.length === 0 ? (
        <Text color={muted} style={{ fontSize: 13 }}>
          {props.empty}
        </Text>
      ) : (
        <LazyColumn modifiers={[fillMaxSize()]}>
          {items.map((i) => (
            <Row key={i.url} modifiers={[fillMaxWidth(), padding(0, 4, 0, 4), openURL(i.url)]}>
              <Box modifiers={[width(4), height(34), background(i.color), cornerRadius(2)]} />
              <Spacer modifiers={[width(8)]} />
              <Column>
                <Text color={text} maxLines={1} style={{ fontSize: 14, fontWeight: '500' }}>
                  {i.title}
                </Text>
                <Text color={muted} maxLines={1} style={{ fontSize: 12 }}>
                  {i.when}
                </Text>
              </Column>
            </Row>
          ))}
        </LazyColumn>
      )}
    </Column>
  );
};

export default createWidget<UpcomingWidgetProps>('UpcomingWidget', UpcomingWidget, { title: 'Luma Calendar', empty: 'Mở Luma để tải lịch', items: [] });
