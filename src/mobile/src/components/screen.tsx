import type { ReactElement, ReactNode } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { useHeaderHeight } from 'expo-router/react-navigation';

import { AppText } from '@/components/app-text';
import { useColors } from '@/theme/colors';
import { space } from '@/theme/layout';

type ScreenProps = {
  children: ReactNode;
  /** Stays at the bottom of the screen, above the keyboard. */
  footer?: ReactNode;
  /** False for a screen without a header, which then starts below the status bar. */
  header?: boolean;
};

/** A screen that opens over the tabs and has a header with a back button. */
export function Screen({ children, footer, header = true }: ScreenProps) {
  const headerHeight = useHeaderHeight();
  return (
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={header ? headerHeight : 0}
      style={styles.fill}>
      <Page edges={[...(header ? [] : ['top' as const]), 'bottom', 'left', 'right']} footer={footer}>
        {children}
      </Page>
    </KeyboardAvoidingView>
  );
}

type ListScreenProps<Item> = {
  /** Above the list. */
  header: ReactElement;
  data: Item[];
  renderItem: (item: Item, index: number) => ReactElement;
  footer: ReactNode;
};

/** Like Screen, for a list that can have hundreds of items. */
export function ListScreen<Item>({ header, data, renderItem, footer }: ListScreenProps<Item>) {
  const colors = useColors();
  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[styles.fill, { backgroundColor: colors.background }]}>
      <FlatList
        data={data}
        keyExtractor={(_, index) => String(index)}
        renderItem={({ item, index }) => renderItem(item, index)}
        ListHeaderComponent={header}
        style={styles.fill}
        contentContainerStyle={[styles.content, styles.list]}
      />
      <View style={styles.footer}>{footer}</View>
    </SafeAreaView>
  );
}

type TabScreenProps = {
  title?: string;
  children: ReactNode;
  /** With it, pulling the page down loads it again. */
  onRefresh?: () => void;
  refreshing?: boolean;
};

/** One of the tabs. It has a large title in the page instead of a header. */
export function TabScreen({ title, children, onRefresh, refreshing = false }: TabScreenProps) {
  return (
    <Page edges={['top', 'left', 'right']} onRefresh={onRefresh} refreshing={refreshing}>
      {title !== undefined && <AppText variant="title">{title}</AppText>}
      {children}
    </Page>
  );
}

type PageProps = {
  edges: Edge[];
  children: ReactNode;
  footer?: ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
};

function Page({ edges, children, footer, onRefresh, refreshing = false }: PageProps) {
  const colors = useColors();
  return (
    <SafeAreaView edges={edges} style={[styles.fill, { backgroundColor: colors.background }]}>
      <ScrollView
        refreshControl={
          onRefresh && (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.text}
              colors={[colors.onMarker]}
              progressBackgroundColor={colors.marker}
            />
          )
        }
        style={styles.fill}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      {footer !== undefined && <View style={styles.footer}>{footer}</View>}
    </SafeAreaView>
  );
}

/** A heading with what belongs to it. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="heading">{title}</AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    paddingBottom: space.xl,
    gap: space.lg,
  },
  /** The messages of a dialogue are closer together than the parts of a page. */
  list: {
    gap: space.md,
  },
  footer: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    gap: space.md,
  },
  section: {
    gap: space.md,
    marginTop: space.sm,
  },
});
