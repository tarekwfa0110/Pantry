import { useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { BORDER, fonts, radius, useStyles, type Palette } from '../theme';

type Props = {
  householdName: string;
  inviteCode: string;
  isOwner: boolean;
  onRotateCode: () => void;
};

export function SettingsScreen({ householdName, inviteCode, isOwner, onRotateCode }: Props) {
  const styles = useStyles(makeStyles);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await Clipboard.setStringAsync(inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const invite = () =>
    Share.share({ message: `Join "${householdName}" on Pantry with invite code ${inviteCode}` });

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.kicker}>Your household</Text>
      <Text style={styles.title}>Settings</Text>
      <Text style={styles.subtitle}>Manage your home and invite the people you share it with.</Text>

      <View style={styles.card}>
        <Text style={styles.label}>HOUSEHOLD</Text>
        <Text style={styles.household}>{householdName}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>INVITATIONS</Text>
        <Text style={styles.sectionTitle}>Invite someone</Text>
        <Text style={styles.description}>Share this code with someone you want to add to your household.</Text>
        <View style={styles.codeBox}>
          <Text style={styles.code} selectable>{inviteCode}</Text>
        </View>
        <View style={styles.actions}>
          <Pressable style={styles.secondary} onPress={copy}>
            <Text style={styles.secondaryText}>{copied ? 'Copied' : 'Copy code'}</Text>
          </Pressable>
          <Pressable style={styles.primary} onPress={invite}>
            <Text style={styles.primaryText}>Share invite</Text>
          </Pressable>
        </View>
        {isOwner && (
          <Pressable onPress={onRotateCode} hitSlop={8} style={styles.rotate}>
            <Text style={styles.link}>Replace invitation code</Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    content: { flexGrow: 1, paddingHorizontal: 22, paddingTop: 24, paddingBottom: 32 },
    kicker: { fontSize: 12, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase', color: c.inkSoft },
    title: { fontFamily: fonts.display, fontSize: 36, color: c.ink, marginTop: 4 },
    subtitle: { fontSize: 15, lineHeight: 22, color: c.inkSoft, marginTop: 6, marginBottom: 24, maxWidth: 340 },
    card: {
      borderWidth: BORDER,
      borderColor: c.hairline,
      borderRadius: radius.card,
      backgroundColor: c.surface,
      padding: 18,
      marginBottom: 14,
    },
    label: { fontSize: 11, fontWeight: '700', letterSpacing: 1.1, color: c.inkSoft },
    household: { fontFamily: fonts.display, fontSize: 24, color: c.ink, marginTop: 8 },
    sectionTitle: { fontFamily: fonts.display, fontSize: 22, color: c.ink, marginTop: 12 },
    description: { fontSize: 14, lineHeight: 20, color: c.inkSoft, marginTop: 6 },
    codeBox: {
      borderWidth: 1,
      borderColor: c.hairline,
      borderRadius: 12,
      backgroundColor: c.bg,
      alignItems: 'center',
      paddingVertical: 16,
      marginTop: 16,
    },
    code: { fontSize: 22, fontWeight: '700', letterSpacing: 3, color: c.ink },
    actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
    secondary: {
      flex: 1,
      borderWidth: BORDER,
      borderColor: c.outline,
      borderRadius: radius.pill,
      paddingVertical: 13,
      alignItems: 'center',
    },
    secondaryText: { color: c.ink, fontSize: 14, fontWeight: '700' },
    primary: {
      flex: 1,
      borderWidth: BORDER,
      borderColor: c.outline,
      borderRadius: radius.pill,
      backgroundColor: c.accent,
      paddingVertical: 13,
      alignItems: 'center',
    },
    primaryText: { color: c.accentInk, fontSize: 14, fontWeight: '700' },
    rotate: { alignSelf: 'center', paddingTop: 16 },
    link: { color: c.inkSoft, fontSize: 13, fontWeight: '600' },
  });
