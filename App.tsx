import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from './src/lib/supabase';
import { useMembership, useSession } from './src/hooks/useSession';
import { Onboarding } from './src/screens/Onboarding';
import { Household } from './src/screens/Household';
import { fonts, useStyles, type Palette } from './src/theme';

export default function App() {
  const styles = useStyles(makeStyles);
  const session = useSession();
  const userId = session?.user.id;
  const { membership, loadError, refresh } = useMembership(userId);
  const [signInError, setSignInError] = useState<string | null>(null);

  useEffect(() => {
    if (session !== null) return;
    supabase.auth.signInAnonymously().then(({ error }) => {
      if (error) setSignInError(error.message);
    });
  }, [session]);

  let content;
  if (signInError) content = <Notice text={signInError} />;
  else if (session && membership === undefined && loadError) content = <Notice text={loadError} />;
  else if (!session || membership === undefined) content = <Notice text="Connecting…" />;
  else
    content =
      membership === null ? (
        <Onboarding onDone={refresh} />
      ) : (
        <Household membership={membership} onChanged={refresh} />
      );

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={styles.root}>
        <StatusBar style="auto" />
        <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
          {content}
        </SafeAreaView>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}

function Notice({ text }: { text: string }) {
  const styles = useStyles(makeStyles);
  return (
    <View style={styles.notice}>
      <Text style={styles.noticeText}>{text}</Text>
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: c.bg },
    notice: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
    noticeText: { fontFamily: fonts.display, fontSize: 18, color: c.inkSoft, textAlign: 'center' },
  });
