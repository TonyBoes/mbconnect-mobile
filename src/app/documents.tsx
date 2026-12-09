import { useRouter } from 'expo-router';

import { useAppMode } from '../data/AppModeProvider';
import { useBulletins } from '../data/BulletinsProvider';
import { bulletinsForYear } from '../domain/bulletins';
import { bundledPdf } from '../documents/bundledPdfs';
import { usePdfOpener } from '../documents/usePdfOpener';
import { spacing } from '../theme';
import { Button, Card, FreshnessNotice, Screen, Text } from '../ui';

export default function DocumentsScreen() {
  const router = useRouter();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const pdf = usePdfOpener();
  const { flags } = useAppMode();
  const { bulletins, freshness, syncedAt } = useBulletins();
  const list = bulletinsForYear(bulletins, flags.year ?? new Date().getFullYear());
  return (
    <Screen title="Business Documents" onBack={back}>
      {pdf.status}
      <Card style={{ gap: spacing.m }}>
        <Text v="headline" accessibilityRole="header">Book of Reports</Text>
        <Text>The Book of Reports is essential for conducting the business of the Missouri Baptist Convention. It contains reports from all MBC entities and committees, as well as the proposed budget for the upcoming year.</Text>
        <Button label="2026 Book of Reports" onPress={() => pdf.open(bundledPdf.report2026)} />
        <Button label="BHHM/MBCH Recommendation" onPress={() => pdf.open(bundledPdf.bhhmRecommendation)} />
      </Card>
      <Card style={{ gap: spacing.m }}>
        <Text v="headline" accessibilityRole="header">Bulletins</Text>
        <Text>Bulletins contain the schedule for each day of the annual meeting, as well as any last-minute changes or updates.</Text>
        <FreshnessNotice state={freshness} syncedAt={syncedAt} noun="bulletins" empty={list.length === 0} />
        {/* Only once we have checked: while checking or unavailable we don't know that none exist. */}
        {list.length === 0 && freshness === 'fresh' ? <Text v="headline">No bulletins have been posted yet.</Text> : null}
        {list.map((b) => (
          <Button key={b.id} label={b.title} onPress={() => pdf.open({ url: b.link, revision: b.revision })} />
        ))}
      </Card>
      <Card style={{ gap: spacing.m }}>
        <Text v="headline" accessibilityRole="header">Documents from 2025</Text>
        <Text>These documents are from last year&apos;s annual meeting. They are provided for reference purposes only.</Text>
        <Button label="2025 Book of Reports" onPress={() => pdf.open(bundledPdf.report2025)} />
        <Button label="2025 Tuesday Morning Bulletin" onPress={() => pdf.open(bundledPdf.tuesdayMorning2025)} />
        <Button label="2025 Tuesday Afternoon Bulletin" onPress={() => pdf.open(bundledPdf.tuesdayAfternoon2025)} />
        <Button label="2025 Credentials Committee Task Force Report" onPress={() => pdf.open(bundledPdf.taskForce2025)} />
      </Card>
    </Screen>
  );
}
