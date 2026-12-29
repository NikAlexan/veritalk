import type { ReportContent } from '../api/types.ts';
import { INDICATORS, LEVELS, NOTICE } from './safety.ts';

/**
 * A report as a message for another app. It repeats the notice and the emergency numbers, because
 * the relative sees it without the app around it (SR-14).
 */
export function shareText({ level, risks, protective }: ReportContent): string {
  const group = (title: string, findings: (typeof risks | typeof protective)[number][]) =>
    findings.length === 0
      ? []
      : [`${title}:\n${findings.map((f) => `• ${INDICATORS[f.type]}: «${f.phrase}»`).join('\n')}`];
  return [
    'Отчёт VeriTalk о разговоре',
    NOTICE,
    `${LEVELS[level].title}. ${LEVELS[level].text}`,
    ...group('Признаки риска', risks),
    ...group('На что можно опереться', protective),
    'Если опасность есть прямо сейчас, звоните 112 или 103. Психологическая поддержка: 111.',
  ].join('\n\n');
}
