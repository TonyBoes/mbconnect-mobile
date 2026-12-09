import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { spacing, ThemeProvider } from '../../theme';
import { Banner, Card, Chip, Grid, Icon, ListRow, Photo, Screen, Tabs, Text, Tile } from '../../ui';

// Dev-only screenshot page: every primitive on one screen. `?fs=2` simulates the phone's text size
// (real devices use the real font scale). Renders nothing in a production build.
export default function DevPrimitives() {
  const { fs } = useLocalSearchParams<{ fs?: string }>();
  if (!__DEV__) return null;
  const scale = fs ? Number(fs) : undefined;
  return (
    <ThemeProvider fontScale={scale && scale > 0 ? scale : undefined}>
      <Screen title="Primitives" large>
        <Text v="title">Type scale</Text>
        <Card>
          <Text v="largeTitle">Large title</Text>
          <Text v="title">Title</Text>
          <Text v="headline">Headline</Text>
          <Text v="body">Body text reads like this.</Text>
          <Text v="subhead" c="textSecondary">Subhead, secondary colour</Text>
          <Text v="footnote" c="textSecondary">Footnote</Text>
          <Text v="caption" c="textSecondary">Caption</Text>
        </Card>

        <Text v="title">Chips</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s }}>
          <Chip label="Neutral" />
          <Chip label="Selected" tone="selected" />
          <Chip label="Visited" tone="success" icon="checkmark-circle" />
          <Chip label="Pending" tone="warning" icon="time" />
          <Chip label="Missed" tone="danger" icon="alert-circle" />
        </View>

        <Text v="title">Banners</Text>
        <Banner tone="success" icon="checkmark-circle" text="You are checked in" />
        <Banner tone="warning" icon="time" text="Schedule changed" chevron />
        <Banner tone="danger" icon="alert-circle" text="Offline: showing saved data" />

        <Text v="title">Segment tabs</Text>
        <Tabs items={['Current', 'Missions', 'Meeting', 'Events']} active={0} />

        <Text v="title">List rows</Text>
        <Card>
          <ListRow title="Opening session" subtitle="Main hall, 9:00 AM" meta="Tuesday" chevron bold />
          <ListRow title="Annual report" meta="Dec 8" leading={<Photo kind="thumb" src={require('../../../assets/images/icon.png')} />} trailing={<Icon name="link" size="m" c="textSecondary" />} stack last />
        </Card>

        <Text v="title">Tiles</Text>
        <Grid cols={2}>
          <Tile icon="calendar-outline" label="Schedule" />
          <Tile icon="newspaper-outline" label="News" />
          <Tile icon="map-outline" label="Maps" />
        </Grid>

        <Text v="title">Photos</Text>
        <Photo src={require('../../../assets/images/icon.png')} />
        <View style={{ flexDirection: 'row', gap: spacing.m }}>
          <Photo kind="logo" src={require('../../../assets/images/icon.png')} />
          <Photo kind="logo" round src={require('../../../assets/images/icon.png')} />
        </View>
      </Screen>
    </ThemeProvider>
  );
}
