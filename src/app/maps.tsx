import { useRouter } from 'expo-router';

import { bundledPdf } from '../documents/bundledPdfs';
import { usePdfOpener } from '../documents/usePdfOpener';
import { navigateToMeeting } from '../maps/navigation';
import { spacing } from '../theme';
import { Button, Card, Screen, Text } from '../ui';

export default function MapsScreen() {
  const router = useRouter();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const pdf = usePdfOpener();
  return (
    <Screen title="Maps" onBack={back}>
      {pdf.status}
      <Card style={{ gap: spacing.m }}>
        <Text v="headline" accessibilityRole="header">Facility Layout</Text>
        <Text>Click the buttons below to view Annual Meeting layout maps.</Text>
        <Button label="Upper Level Map" onPress={() => pdf.open(bundledPdf.upperMap)} />
        <Button label="Lower Level Map" onPress={() => pdf.open(bundledPdf.lowerMap)} />
      </Card>
      <Card style={{ gap: spacing.m }}>
        <Text v="headline" accessibilityRole="header">Directions</Text>
        <Text>The 2026 Annual Meeting will take place at the St. Charles Convention Center in St. Charles, MO.</Text>
        <Button label="Navigate to the Meeting" onPress={() => void navigateToMeeting()} />
      </Card>
    </Screen>
  );
}
