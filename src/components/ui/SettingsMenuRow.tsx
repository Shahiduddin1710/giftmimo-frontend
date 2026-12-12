import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { AppText } from '@/components/ui/AppText';
import {
  LEGAL_DOCUMENT_LIST,
  LegalDocumentType,
  openLegalDocument,
} from '@/config/legal';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Spacing } from '@/theme/tokens';

const LEGAL_ICONS: Record<LegalDocumentType, keyof typeof MaterialIcons.glyphMap> = {
  terms: 'description',
  privacy: 'policy',
};

export interface SettingsMenuRowProps {
  icon: keyof typeof MaterialIcons.glyphMap;
  title: string;
  subtitle?: string;
  onPress: () => void;
  danger?: boolean;
}

export function SettingsMenuRow({
  icon,
  title,
  subtitle,
  onPress,
  danger = false,
}: SettingsMenuRowProps) {
  const theme = useAppTheme();
  const fg = danger ? theme.error : theme.onSurface;

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      pressScale={0.985}
      pressOpacity={0.94}
      style={({ pressed }) => [
        styles.menuRow,
        {
          backgroundColor: pressed ? theme.surfaceVariant : theme.surface,
        },
      ]}
    >
      <View
        style={[
          styles.menuIconBox,
          { backgroundColor: danger ? theme.surfaceVariant : theme.softLavender },
        ]}
      >
        <MaterialIcons
          name={icon}
          size={20}
          color={danger ? theme.error : theme.primaryAccent}
        />
      </View>
      <View style={styles.menuCopy}>
        <AppText variant="labelLg" color={fg} numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="labelSm" color={theme.onSurfaceVariant} numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <MaterialIcons name="chevron-right" size={20} color={theme.onSurfaceVariant} />
    </AnimatedPressable>
  );
}

export function SettingsGroupCard({ children }: { children: React.ReactNode }) {
  const theme = useAppTheme();
  return (
    <View
      style={[
        styles.groupCard,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
    >
      {children}
    </View>
  );
}

export function SettingsRowDivider() {
  const theme = useAppTheme();
  return <View style={[styles.divider, { backgroundColor: theme.border }]} />;
}

export function LegalDocumentRows() {
  return (
    <>
      {LEGAL_DOCUMENT_LIST.map((doc, index) => (
        <React.Fragment key={doc.type}>
          {index > 0 ? <SettingsRowDivider /> : null}
          <SettingsMenuRow
            icon={LEGAL_ICONS[doc.type]}
            title={doc.title}
            subtitle={doc.subtitle}
            onPress={() => openLegalDocument(doc.type)}
          />
        </React.Fragment>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  groupCard: {
    borderRadius: Radius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.md,
    minHeight: 56,
  },
  menuIconBox: {
    width: 38,
    height: 38,
    borderRadius: Radius.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  divider: {
    height: 1,
    marginLeft: 66,
  },
});
