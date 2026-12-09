import { describe, expect, it } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { ThemeProvider } from '../theme';
import { Tile } from '../ui';

const show = (ui: React.ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

describe('Tile', () => {
  it('shows the icon and label when there is no image', async () => {
    await show(<Tile icon="heart-outline" label="Give" />);
    expect(screen.getByText('Give')).toBeTruthy();
    expect(screen.queryByTestId('tile-image')).toBeNull();
  });

  it('fills with the image, naming the tile by its label for screen readers', async () => {
    await show(<Tile icon="heart-outline" label="Give" image="https://example.org/give.png" />);
    expect(screen.getByTestId('tile-image')).toBeTruthy();
    expect(screen.getByLabelText('Give')).toBeTruthy();
    expect(screen.queryByText('Give')).toBeNull();
  });

  it('falls back to the icon and label when the image fails to load', async () => {
    await show(<Tile icon="heart-outline" label="Give" image="https://example.org/broken.png" />);
    await fireEvent(screen.getByTestId('tile-image'), 'error');
    expect(screen.queryByTestId('tile-image')).toBeNull();
    expect(screen.getByText('Give')).toBeTruthy();
  });
});
