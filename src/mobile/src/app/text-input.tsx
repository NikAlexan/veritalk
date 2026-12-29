import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Keyboard, StyleSheet, TextInput, View } from 'react-native';

import { pickChatFile } from '@/analysis/chat-file';
import {
  lengthOf,
  MAX_LENGTH,
  MAX_LINES,
  MIN_LINES,
  parseDialogue,
  takeLast,
  toText,
  type Line,
} from '@/analysis/dialogue';
import { useDraft } from '@/analysis/draft-context';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { ContactsRow } from '@/components/contacts-row';
import { EmptyState } from '@/components/empty-state';
import { FailedAnalysis } from '@/components/failed-analysis';
import {
  ClipboardTextIcon,
  FileArrowUpIcon,
  LockSimpleIcon,
  XIcon,
  type Icon,
} from '@/components/icons';
import { Notice } from '@/components/notice';
import { PressableScale } from '@/components/pressable-scale';
import { Screen } from '@/components/screen';
import { plural } from '@/content/format';
import { useSession } from '@/session/session-context';
import { useColors } from '@/theme/colors';
import { font } from '@/theme/fonts';
import { radius, space, TOUCH_TARGET } from '@/theme/layout';

const FILE_PROBLEMS = {
  'too-big': 'Файл слишком большой.',
  failed: 'Не удалось прочитать файл. Нужен текстовый файл (.txt).',
};

const messages = (count: number) => plural(count, 'реплика', 'реплики', 'реплик');

export default function TextInputScreen() {
  const colors = useColors();
  const router = useRouter();
  const { consents } = useSession();
  const { text, setText } = useDraft();
  const [focused, setFocused] = useState(false);
  const [tooShort, setTooShort] = useState(false);
  /** What happened to a file or to a text that was too long. */
  const [message, setMessage] = useState<string | null>(null);

  const lines = parseDialogue(text);
  const length = lengthOf(lines);
  const tooLong = length > MAX_LENGTH || lines.length > MAX_LINES;
  const empty = text.trim() === '';

  function change(next: string) {
    setText(next);
    setTooShort(false);
    setMessage(null);
  }

  function keepLast(all: Line[]) {
    const kept = takeLast(all);
    change(toText(kept));
    if (kept.length < all.length) {
      setMessage(`Оставлены последние ${messages(kept.length)} из ${all.length}.`);
    }
  }

  // The app reads the clipboard only here, after a tap (SR-11).
  async function paste() {
    const pasted = await Clipboard.getStringAsync();
    if (pasted !== '') change(empty ? pasted : `${text}\n${pasted}`);
  }

  async function importFile() {
    const file = await pickChatFile();
    if (file.state === 'cancelled') return;
    if (file.state !== 'ok') return setMessage(FILE_PROBLEMS[file.state]);
    const chat = parseDialogue(file.text);
    if (chat.length === 0) return setMessage('В файле нет реплик.');
    keepLast(chat);
  }

  function next() {
    Keyboard.dismiss();
    if (lines.length < MIN_LINES) return setTooShort(true);
    router.push('/speakers');
  }

  if (!consents.analysis) {
    return (
      <Screen>
        <EmptyState icon={LockSimpleIcon} title="Анализ выключен" text="Нужно ваше согласие.">
          <Button label="Открыть согласие" onPress={() => router.push('/consent')} />
        </EmptyState>
        <ContactsRow />
      </Screen>
    );
  }

  return (
    <Screen footer={<Button label="Далее" disabled={empty || tooLong} onPress={next} />}>
      <Notice />
      {tooShort && <FailedAnalysis code="text_too_short" />}
      <View
        style={[
          styles.field,
          {
            backgroundColor: colors.card,
            borderColor: focused ? colors.text : colors.controlBorder,
          },
        ]}>
        <View style={[styles.tools, { borderBottomColor: colors.border }]}>
          <Tool icon={ClipboardTextIcon} label="Вставить" onPress={paste} />
          <Tool icon={FileArrowUpIcon} label="Файл" onPress={importFile} />
          {text !== '' && <Tool icon={XIcon} label="Очистить" onPress={() => change('')} />}
        </View>
        <TextInput
          accessibilityLabel="Текст разговора"
          multiline
          value={text}
          onChangeText={change}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={'Я: Как ты?\nИмя: …'}
          placeholderTextColor={colors.textSecondary}
          cursorColor={colors.text}
          selectionColor={colors.marker}
          style={[styles.input, { color: colors.text }]}
        />
      </View>
      <View style={styles.counts}>
        <AppText variant="small" color="textSecondary">
          {empty ? 'Каждая реплика с новой строки' : messages(lines.length)}
        </AppText>
        <AppText variant="small" color={tooLong ? 'onDangerSoft' : 'textSecondary'}>
          {length.toLocaleString('ru')} / {MAX_LENGTH.toLocaleString('ru')}
        </AppText>
      </View>
      {message !== null && <AppText accessibilityLiveRegion="polite">{message}</AppText>}
      {tooLong && (
        <>
          <AppText accessibilityLiveRegion="polite">
            Можно отправить до {MAX_LENGTH.toLocaleString('ru')} знаков и до {messages(MAX_LINES)}.
          </AppText>
          <Button
            kind="secondary"
            label="Оставить последние реплики"
            onPress={() => keepLast(lines)}
          />
        </>
      )}
      {empty && (
        <AppText variant="small" color="textSecondary">
          Из WhatsApp: откройте чат, «Ещё», «Экспорт чата», «Без файлов». Сохраните файл и выберите
          его здесь.
        </AppText>
      )}
    </Screen>
  );
}

function Tool({ icon: IconView, label, onPress }: { icon: Icon; label: string; onPress: () => void }) {
  const colors = useColors();
  return (
    <PressableScale onPress={onPress} style={styles.tool}>
      <IconView size={20} color={colors.text} />
      <AppText variant="smallStrong">{label}</AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  field: {
    borderRadius: radius.lg,
    borderWidth: 1.5,
  },
  input: {
    height: 240,
    padding: space.lg,
    fontFamily: font.regular,
    fontSize: 16,
    lineHeight: 24,
    textAlignVertical: 'top',
  },
  tools: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tool: {
    minHeight: TOUCH_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space.sm,
  },
  counts: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: space.md,
    marginTop: -space.sm,
  },
});
