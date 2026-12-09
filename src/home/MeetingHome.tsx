import React from 'react';

import { UnreadAlertsBanner } from '../alerts/UnreadAlertsBanner';
import { useAppMode } from '../data/AppModeProvider';
import { HomeTiles } from './HomeTiles';
import { MeetingCarousel } from './MeetingCarousel';

/** Meeting Home (round-2 M1): no title; carousel, unread banner, then the tiles. Used on Home and at /meeting. */
export function MeetingHome() {
  const { flags } = useAppMode();
  return (
    <>
      <MeetingCarousel />
      <UnreadAlertsBanner />
      <HomeTiles flags={flags} meeting />
    </>
  );
}
