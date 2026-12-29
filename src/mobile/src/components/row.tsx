import type { ReactNode } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { CaretRightIcon, type Icon } from '@/components/icons';
import { PressableScale } from '@/components/pressable-scale';
import { useColors, type Colors } from '@/theme/colors';
import { space } from '@/theme/layout';

type RowProps = {
  icon?: Icon;
  title: string;
  text?: string;
  color?: keyof Colors;
  /** Shown at the end of the row. */
  end?: ReactNode;
};

export function Row({ icon: IconView, title, text, color = 'text', end }: RowProps) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      {IconView && (
        <View style={text !== undefined && styles.iconTop}>
          <IconView size={24} color={colors[color]} />
        </View>
      )}
      <View style={styles.texts}>
        <AppText variant="bodyStrong" color={color}>
          {title}
        </AppText>
        {text !== undefined && (
          <AppText variant="small" color="textSecondary">
            {text}
          </AppText>
        )}
      </View>
      {end}
    </View>
  );
}

export function PressableRow({
  onPress,
  end,
  accessibilityLabel,
  ...props
}: RowProps & { onPress: () => void; accessibilityLabel?: string }) {
  const colors = useColors();
  return (
    <PressableScale onPress={onPress} accessibilityLabel={accessibilityLabel}>
      <Row
        {...props}
        end={
          end === undefined ? (
            <CaretRightIcon size={18} weight="bold" color={colors.textSecondary} />
          ) : (
            end
          )
        }
      />
    </PressableScale>
  );
}

type SwitchRowProps = Omit<RowProps, 'end'> & {
  value: boolean;
  onChange: (value: boolean) => void;
};

export function SwitchRow({ value, onChange, ...props }: SwitchRowProps) {
  const colors = useColors();
  return (
    <Row
      {...props}
      end={
        <Switch
          accessibilityLabel={props.title}
          accessibilityHint={props.text}
          value={value}
          onValueChange={onChange}
          trackColor={{ true: colors.primary, false: colors.controlBorder }}
          thumbColor={value ? colors.onPrimary : '#FFFFFF'}
          ios_backgroundColor={colors.controlBorder}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  /** Beside the title when there is text under it. */
  iconTop: {
    alignSelf: 'flex-start',
  },
  texts: {
    flex: 1,
    gap: 2,
  },
});
