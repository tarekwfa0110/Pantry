import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { Alert } from 'react-native';
import { supabase } from './supabase';

type Row = Record<string, unknown>;

export type Op = {
  table: 'catalog_items' | 'list_entries';
  action: 'insert' | 'update' | 'delete';
  id: string;
  values?: Row;
};

const KEY = 'outbox';

// Every queue read and write runs one at a time, in order.
let chain: Promise<void> = Promise.resolve();
const serial = (task: () => Promise<void>) => {
  const run = chain.then(task);
  chain = run.catch(() => undefined);
  return run;
};

const readQueue = async (): Promise<Op[]> => JSON.parse((await AsyncStorage.getItem(KEY)) ?? '[]');
const writeQueue = (ops: Op[]) => AsyncStorage.setItem(KEY, JSON.stringify(ops));

const send = (op: Op) => {
  const table = supabase.from(op.table);
  if (op.action === 'insert') return table.insert(op.values ?? {});
  if (op.action === 'update') return table.update(op.values ?? {}).eq('id', op.id);
  return table.delete().eq('id', op.id);
};

const drain = () =>
  serial(async () => {
    let queue = await readQueue();
    while (queue.length > 0) {
      const { error } = await send(queue[0]);
      if (error) {
        // Offline: keep the op and stop. Online: the server rejected it, so drop it.
        const { isConnected } = await NetInfo.fetch();
        if (!isConnected) return;
        Alert.alert('Sync failed', error.message);
      }
      queue = queue.slice(1);
      await writeQueue(queue);
    }
  });

export function enqueue(op: Op) {
  serial(async () => writeQueue([...(await readQueue()), op]));
  return drain();
}

export const flush = drain;

export async function hasPending() {
  return (await readQueue()).length > 0;
}
