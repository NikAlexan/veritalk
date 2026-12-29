import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import type { Finding, ProtectiveType, ReportContent, RiskType } from '@/api/types';
import { AppText } from '@/components/app-text';
import { CallButtons } from '@/components/call-buttons';
import { ContactsRow } from '@/components/contacts-row';
import { LevelPanel } from '@/components/level-panel';
import { MessageBubble } from '@/components/message-bubble';
import { Notice } from '@/components/notice';
import { Section } from '@/components/screen';
import { formatDate } from '@/content/format';
import { INDICATORS } from '@/content/safety';
import { useColors } from '@/theme/colors';
import { font } from '@/theme/fonts';
import { space } from '@/theme/layout';

type AnyFinding = Finding<RiskType | ProtectiveType>;

type ReportViewProps = {
  content: ReportContent;
  /** The messages of the dialogue, right after the analysis only (FR-12, RD-2). */
  messages?: string[];
  /** Who "user" is for the reader: "Вы", or the name of the relative who shared the report. */
  userLabel?: string;
};

const LANGUAGE_NAMES = { ru: 'русский', kk: 'казахский' } as const;

/** A report as its owner and a relative both see it. */
export function ReportView({ content, messages, userLabel = 'Вы' }: ReportViewProps) {
  const { level, risks, protective, languages, createdAt } = content;
  const names = languages.map((language) => LANGUAGE_NAMES[language]).join(' и ');
  return (
    <>
      <Notice />
      <LevelPanel level={level} />
      <CallButtons support />
      <ContactsRow />
      <Findings title="Признаки риска" findings={risks} messages={messages} userLabel={userLabel} />
      <Findings
        title="На что можно опереться"
        findings={protective}
        messages={messages}
        userLabel={userLabel}
      />
      <AppText variant="small" color="textSecondary">
        {formatDate(createdAt)}. Язык: {names}.
      </AppText>
    </>
  );
}

type FindingsProps = {
  title: string;
  findings: AnyFinding[];
  messages: string[] | undefined;
  userLabel: string;
};

/** The phrases, grouped by what they are a sign of. */
function Findings({ title, findings, messages, userLabel }: FindingsProps) {
  if (findings.length === 0) return null;
  const types = [...new Set(findings.map(({ type }) => type))];
  return (
    <Section title={title}>
      {types.map((type, index) => (
        <Animated.View
          key={type}
          entering={FadeInDown.delay(Math.min(index, 6) * 60).duration(280)}
          style={styles.group}>
          <AppText variant="bodyStrong">{INDICATORS[type]}</AppText>
          {findings
            .filter((finding) => finding.type === type)
            .map((finding, number) => (
              <MessageBubble
                key={number}
                mine={finding.speaker === 'user'}
                label={labelOf(finding, userLabel)}>
                <Phrase finding={finding} messages={messages} />
              </MessageBubble>
            ))}
        </Animated.View>
      ))}
    </Section>
  );
}

function labelOf({ speaker, recent, unclear }: AnyFinding, userLabel: string): string {
  return [
    speaker === 'user' ? userLabel : 'Собеседник',
    ...(recent ? ['недавно'] : []),
    ...(unclear ? ['смысл неясен'] : []),
  ].join(' · ');
}

function Phrase({ finding, messages }: { finding: AnyFinding; messages: string[] | undefined }) {
  const colors = useColors();
  const { phrase, position } = finding;
  const message = position === null ? undefined : messages?.[position.utterance];
  // Python counts characters and JavaScript counts code units, so an emoji before the phrase moves
  // it. The place is used only if the phrase is really there.
  const start =
    message === undefined || position === null
      ? -1
      : message.startsWith(phrase, position.start)
        ? position.start
        : message.indexOf(phrase, position.start);
  const found = message !== undefined && start !== -1;
  return (
    <>
      {found && message.slice(0, start)}
      <AppText color="onMarker" style={[styles.phrase, { backgroundColor: colors.marker }]}>
        {phrase}
      </AppText>
      {found && message.slice(start + phrase.length)}
    </>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: space.sm,
    marginBottom: space.sm,
  },
  phrase: {
    fontFamily: font.semibold,
  },
});
