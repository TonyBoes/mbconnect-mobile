import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { Button } from '../ui/Button';
import { Banner } from '../ui/Banner';
import { Chip } from '../ui/Chip';
import { Icon } from '../ui/Icon';
import { ListRow } from '../ui/ListRow';
import { Text } from '../ui/Text';
import { light, ThemeProvider } from '../theme';

const at = async (fontScale: number, ui: React.ReactElement) => render(<ThemeProvider colors={light} fontScale={fontScale}>{ui}</ThemeProvider>);
const fontSize = (el: Parameters<typeof StyleSheet.flatten>[0]) => StyleSheet.flatten(el)?.fontSize;

describe('Text', () => {
  it('follows the phone text size (body 16 at 2x is 32)', async () => {
    await at(2, <Text>hello</Text>);
    expect(fontSize(screen.getByText('hello').props.style)).toBe(32);
  });
  it('stops growing at its cap (body 16, cap 1.5, 2x gives 24)', async () => {
    await at(2, <Text max={1.5}>hello</Text>);
    expect(fontSize(screen.getByText('hello').props.style)).toBe(24);
  });
  it('fixed ignores the phone text size', async () => {
    await at(2, <Text fixed>hello</Text>);
    expect(fontSize(screen.getByText('hello').props.style)).toBe(16);
  });
  it('drops its line limit above 1.3x', async () => {
    await at(1, <Text clamp={2}>a</Text>);
    expect(screen.getByText('a').props.numberOfLines).toBe(2);
    await at(1.5, <Text clamp={2}>b</Text>);
    expect(screen.getByText('b').props.numberOfLines).toBeUndefined();
  });
});

const iconSize = (id: string) => StyleSheet.flatten(screen.getByTestId(id).props.style)?.fontSize;

describe('Chip and Banner icons follow font scale', () => {
  it('Chip icon: size s 16 at 1x, 32 at 2x', async () => {
    await at(1, <Chip label="Done" tone="success" icon="checkmark" />);
    expect(iconSize('chip-icon')).toBe(16);
    await screen.unmount();
    await at(2, <Chip label="Done" tone="success" icon="checkmark" />);
    expect(iconSize('chip-icon')).toBe(32);
  });
  it('Banner icon: size l 24 at 1x, 48 at 2x', async () => {
    await at(1, <Banner tone="warning" icon="time" text="Changed" />);
    expect(iconSize('banner-icon')).toBe(24);
    await screen.unmount();
    await at(2, <Banner tone="warning" icon="time" text="Changed" />);
    expect(iconSize('banner-icon')).toBe(48);
  });
});

describe('Icon', () => {
  it('respects a cap and fixed', async () => {
    await at(2, <><Icon name="home" size="m" max={1.5} testID="capped" /><Icon name="home" size="m" fixed testID="fixed" /></>);
    expect(iconSize('capped')).toBe(30);
    expect(iconSize('fixed')).toBe(20);
  });
});

describe('ListRow', () => {
  const dir = () => StyleSheet.flatten(screen.getByTestId('list-row').props.style).flexDirection;
  it('is a side-by-side row at normal text size', async () => {
    await at(1, <ListRow title="T" leading={<Text>L</Text>} stack />);
    expect(dir()).toBe('row');
  });
  it('stacks above 1.3x', async () => {
    await at(2, <ListRow title="T" leading={<Text>L</Text>} stack />);
    expect(dir()).toBeUndefined();
  });
});

describe('weights as mbc-app', () => {
  const family = (t: string) => StyleSheet.flatten(screen.getByText(t).props.style)?.fontFamily;
  it('button labels are Medium (ion-button 500), not bold', async () => {
    await at(1, <Button label="Go" onPress={() => {}} />);
    expect(family('Go')).toBe('Roboto_500Medium');
  });
  it('an unselected chip is Regular, a selected chip Bold (_filter-chips.scss:16)', async () => {
    await at(1, <><Chip label="Plain" /><Chip label="Picked" tone="selected" /></>);
    expect(family('Plain')).toBe('Roboto_400Regular');
    expect(family('Picked')).toBe('Roboto_700Bold');
  });
});

describe('tappable Chip announces itself', () => {
  it('exposes its label and selected state', async () => {
    await at(1, <><Chip label="Picked" tone="selected" onPress={() => {}} /><Chip label="Plain" onPress={() => {}} /></>);
    expect(screen.getByRole('button', { name: 'Picked', selected: true })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Plain', selected: false })).toBeTruthy();
  });
});
