import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { AppText } from '@/components/app-text';
import { PressableScale } from '@/components/pressable-scale';
import { useColors } from '@/theme/colors';
import { font } from '@/theme/fonts';
import { radius, space } from '@/theme/layout';

type TextFieldProps = Omit<TextInputProps, 'style' | 'secureTextEntry'> & {
  label: string;
  hint?: string;
  password?: boolean;
};

export function TextField({ label, hint, password = false, ...props }: TextFieldProps) {
  const colors = useColors();
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.field}>
      <AppText variant="smallStrong">{label}</AppText>
      <View
        style={[
          styles.box,
          {
            backgroundColor: colors.card,
            borderColor: focused ? colors.text : colors.controlBorder,
          },
        ]}>
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={hint}
          placeholderTextColor={colors.textSecondary}
          cursorColor={colors.text}
          selectionColor={colors.marker}
          {...props}
          secureTextEntry={password && !visible}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[styles.input, { color: colors.text }]}
        />
        {password && (
          <PressableScale
            accessibilityLabel={visible ? 'Скрыть пароль' : 'Показать пароль'}
            onPress={() => setVisible(!visible)}
            style={styles.toggle}>
            <AppText variant="smallStrong">{visible ? 'Скрыть' : 'Показать'}</AppText>
          </PressableScale>
        )}
      </View>
      {hint !== undefined && (
        <AppText variant="small" color="textSecondary">
          {hint}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: 6,
  },
  box: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 51,
    paddingHorizontal: space.lg,
    fontFamily: font.regular,
    fontSize: 16,
  },
  toggle: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: space.lg,
  },
});
