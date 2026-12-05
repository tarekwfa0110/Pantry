import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export type Membership = {
  householdId: string;
  name: string;
  inviteCode: string;
  isOwner: boolean;
};

export function useSession() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  return session;
}

export function useMembership(userId?: string) {
  const [membership, setMembership] = useState<Membership | null | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);
  const key = `membership:${userId}`;

  const refresh = useCallback(async () => {
    if (!userId) return;
    const { data, error } = await supabase
      .from('household_members')
      .select('household_id, role, households(name, invite_code)')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) {
      setLoadError(error.message);
      return;
    }
    setLoadError(null);
    const row = data as {
      household_id: string;
      role: string;
      households: { name: string; invite_code: string };
    } | null;
    const next: Membership | null = row
      ? {
          householdId: row.household_id,
          name: row.households.name,
          inviteCode: row.households.invite_code,
          isOwner: row.role === 'owner',
        }
      : null;
    setMembership(next);
    await AsyncStorage.setItem(key, JSON.stringify(next));
  }, [userId, key]);

  useEffect(() => {
    setMembership(undefined);
    if (!userId) return;
    AsyncStorage.getItem(key)
      .then((raw) => {
        if (raw) setMembership(JSON.parse(raw));
      })
      .then(refresh);
  }, [userId, key, refresh]);

  return { membership, loadError, refresh };
}
