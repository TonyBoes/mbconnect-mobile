import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { HtmlContent } from '../html/HtmlContent';
import { NewsBody } from '../news/NewsBody';
import { ThemeProvider } from '../theme';
import { Text } from '../ui';
import { tabBarScreenOptions } from '../ui/tabBar';

const family = (label: string) => StyleSheet.flatten(screen.getByText(label).props.style).fontFamily;
const show = (el: React.ReactElement) => render(<ThemeProvider>{el}</ThemeProvider>);

describe('Text fonts', () => {
  it('each variant draws in the family of its weight', async () => {
    await show(<><Text v="largeTitle">a</Text><Text v="body">b</Text><Text v="caption">c</Text></>);
    expect(family('a')).toBe('Roboto_700Bold');
    expect(family('b')).toBe('Roboto_400Regular');
    expect(family('c')).toBe('Roboto_500Medium');
  });
  it('a style fontWeight overrides the variant and is not passed on', async () => {
    await show(<Text v="body" style={{ fontWeight: '700' }}>x</Text>);
    expect(family('x')).toBe('Roboto_700Bold');
    expect(StyleSheet.flatten(screen.getByText('x').props.style).fontWeight).toBeUndefined();
  });
  it('a style fontStyle italic picks the italic family and is not passed on', async () => {
    await show(<><Text v="body" style={{ fontStyle: 'italic' }}>i</Text><Text v="headline" style={{ fontStyle: 'italic' }}>j</Text></>);
    expect(family('i')).toBe('Roboto_400Regular_Italic');
    expect(family('j')).toBe('Roboto_700Bold_Italic');
    expect(StyleSheet.flatten(screen.getByText('i').props.style).fontStyle).toBeUndefined();
  });
  it('HtmlContent: <strong> is Roboto_700Bold, <em> is the italic family', async () => {
    await show(<HtmlContent html="<p>plain <strong>heavy</strong> <em>slanted</em></p>" />);
    expect(family('heavy')).toBe('Roboto_700Bold');
    expect(family('slanted')).toBe('Roboto_400Regular_Italic');
  });
  it('NewsBody: **bold** is Roboto_700Bold, *italic* is the italic family', async () => {
    await show(<NewsBody source="plain **heavy** *slanted*" />);
    expect(family('heavy')).toBe('Roboto_700Bold');
    expect(family('slanted')).toBe('Roboto_400Regular_Italic');
  });
  it('the tab bar badge uses the Medium family', () => {
    expect(tabBarScreenOptions({ surface: 'x', border: 'x', background: 'x', danger: { text: 'x' }, onDanger: 'x' } as never).tabBarBadgeStyle.fontFamily).toBe('Roboto_500Medium');
  });
});
