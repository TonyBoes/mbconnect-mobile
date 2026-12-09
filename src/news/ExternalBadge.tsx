import React from 'react';

import { Chip } from '../ui';

// On a story that is only a link: says what a tap does. Text and icon, never colour alone.
export function ExternalBadge({ type }: { type?: 'web' | 'pdf' }) {
  return type === 'pdf' ? <Chip label="PDF" icon="document-text-outline" /> : <Chip label="Opens in browser" icon="open-outline" />;
}
