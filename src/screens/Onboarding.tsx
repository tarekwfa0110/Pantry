import { useRef, useState, type ComponentRef } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { supabase } from '../lib/supabase';
import { BORDER, fonts, radius, useStyles, type Palette } from '../theme';

type Props = { onDone: () => void };
type Mode = 'create' | 'join';

export function Onboarding({ onDone }: Props) {
  const styles = useStyles(makeStyles);
  const inviteCodeRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [mode, setMode] = useState<Mode>('create');
  const [yourName, setYourName] = useState('');
  const [value, setValue] = useState('');

  const submit = async () => {
    const dname = yourName.trim();
    const trimmedValue = value.trim();
    const missing: string[] = [];
    if (!dname) missing.push('Your name');
    if (!trimmedValue) missing.push(mode === 'create' ? 'Household name' : 'Invite code');
    if (missing.length > 0) {
      Alert.alert('Missing information', `Please enter: ${missing.join(' and ')}.`);
      return;
    }
    const { error } =
      mode === 'create'
        ? await supabase.rpc('create_household', { dname, hname: trimmedValue })
        : await supabase.rpc('join_household', { dname, code: trimmedValue.toLowerCase() });
    if (error) return Alert.alert(error.message);
    onDone();
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View style={styles.form}>
          <Text style={styles.kicker}>Welcome to</Text>
          <Text style={styles.title}>Pantry</Text>
          <Text style={styles.sub}>Start a shared list for your home, or join one with a code.</Text>

          <View style={styles.tabs}>
            {(['create', 'join'] as const).map((key) => (
              <Pressable key={key} onPress={() => setMode(key)} style={[styles.tab, mode === key && styles.tabActive]}>
                <Text style={[styles.tabText, mode === key && styles.tabTextActive]}>
                  {key === 'create' ? 'Create home' : 'Join home'}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Your name</Text>
          <TextInput
            style={styles.input}
            value={yourName}
            onChangeText={setYourName}
            placeholder="e.g. Sam"
            placeholderTextColor={styles.placeholder.color}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => inviteCodeRef.current?.focus()}
          />

          <Text style={styles.label}>{mode === 'create' ? 'Household name' : 'Invite code'}</Text>
          <TextInput
            ref={inviteCodeRef}
            style={styles.input}
            value={value}
            onChangeText={setValue}
            autoCapitalize={mode === 'join' ? 'none' : 'sentences'}
            onSubmitEditing={submit}
            returnKeyType="done"
            placeholder={mode === 'create' ? 'e.g. The Hendersons' : 'Paste your code'}
            placeholderTextColor={styles.placeholder.color}
          />

          <Pressable style={styles.button} onPress={submit}>
            <Text style={styles.buttonText}>{mode === 'create' ? 'Create home' : 'Join home'}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    scrollContent: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 32 },
    form: { width: '100%', maxWidth: 520, alignSelf: 'center' },
    kicker: { fontSize: 14, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase', color: c.inkSoft },
    title: { fontFamily: fonts.display, fontSize: 48, color: c.ink, marginTop: 4 },
    sub: { fontSize: 16, color: c.inkSoft, marginTop: 8, marginBottom: 28, lineHeight: 22 },
    tabs: { flexDirection: 'row', gap: 10, marginBottom: 24 },
    tab: {
      flex: 1,
      paddingVertical: 12,
      borderWidth: BORDER,
      borderColor: c.outline,
      borderRadius: radius.pill,
      alignItems: 'center',
      backgroundColor: c.surface,
    },
    tabActive: { backgroundColor: c.ink },
    tabText: { fontSize: 15, fontWeight: '600', color: c.ink },
    tabTextActive: { color: c.bg },
    label: { fontSize: 12, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase', color: c.inkSoft, marginBottom: 8 },
    input: {
      borderWidth: BORDER,
      borderColor: c.outline,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 14,
      fontSize: 16,
      color: c.ink,
      backgroundColor: c.surface,
      marginBottom: 18,
    },
    placeholder: { color: c.inkSoft },
    button: {
      marginTop: 8,
      backgroundColor: c.accent,
      borderWidth: BORDER,
      borderColor: c.outline,
      borderRadius: radius.pill,
      paddingVertical: 15,
      alignItems: 'center',
    },
    buttonText: { color: c.accentInk, fontWeight: '700', fontSize: 16 },
  });
