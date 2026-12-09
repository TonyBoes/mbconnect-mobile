import { Platform } from 'react-native';

import { openOwnUrl, openSafeUrl } from '../html/openUrl';

// The meeting venue, as in mbc-app (data/maps.ts).
export const meetingLocation = {
  title: 'St. Charles Convention Center',
  street: '1 Convention Center Plaza',
  city: 'St. Charles',
  state: 'MO',
  postalCode: '63303',
  country: 'USA',
  link: 'https://maps.google.com/?q=St.+Charles+Convention+Center,+1+Convention+Center+Plaza,+St.+Charles,+MO+63303',
};

/** Driving directions in the phone's maps app (Apple Maps, Google navigation); the stored web link on the web or when that fails. */
export async function navigateToMeeting(): Promise<void> {
  const { street, city, state, postalCode, country, link } = meetingLocation;
  const destination = encodeURIComponent(`${street}, ${city}, ${state} ${postalCode}, ${country}`);
  const url = Platform.OS === 'ios' ? `maps://?daddr=${destination}&dirflg=d` : Platform.OS === 'android' ? `google.navigation:q=${destination}` : link;
  try {
    await openOwnUrl(url);
  } catch {
    await openSafeUrl(link, { httpsOnly: true });
  }
}
