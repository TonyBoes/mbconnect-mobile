import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { HtmlContent } from '../html/HtmlContent';
import { ThemeProvider } from '../theme';

const show = (html: string) => render(<ThemeProvider><HtmlContent html={html} /></ThemeProvider>);

describe('HtmlContent', () => {
  it('draws the seeded directory alert and opens its mailto link', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
    await show('<p>Please check your church\'s <em>contact details</em> and send corrections to <a href="mailto:info@mobaptist.org">the office</a>.</p>');
    expect(screen.getByText('contact details')).toBeTruthy();
    await fireEvent.press(screen.getByText('the office'));
    expect(open).toHaveBeenCalledWith('mailto:info@mobaptist.org');
    open.mockRestore();
  });

  it('draws list items with bullets or numbers', async () => {
    await show('<ul><li>Pastors and spouses</li></ul><ol><li>First</li></ol>');
    expect(screen.getByText('Pastors and spouses')).toBeTruthy();
    expect(screen.getByText('•')).toBeTruthy();
    expect(screen.getByText('1.')).toBeTruthy();
  });

  it('hostile input draws only harmless text and no tappable javascript link', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
    await show('<script>alert(1)</script><p onclick="x()">safe <a href="javascript:alert(1)">trap</a></p><style>p{}</style>');
    expect(screen.queryByText(/alert\(1\)/)).toBeNull();
    await fireEvent.press(screen.getByText('safe trap'));
    expect(open).not.toHaveBeenCalled();
    expect(screen.queryAllByRole('link')).toHaveLength(0);
    open.mockRestore();
  });
});
