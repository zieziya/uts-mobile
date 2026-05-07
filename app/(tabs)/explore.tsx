import * as Clipboard from 'expo-clipboard';
import { collection, doc, onSnapshot, query, setDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import {
  loadExpoPushToken,
  saveExpoPushToken,
} from '@/lib/expo-push-token-store';
import { auth, db } from '@/lib/firebase';
import { registerForPushNotifications, type PushTokenResult } from '@/lib/notifications';

export default function ExplorerScreen() {
  const [result, setResult] = useState<PushTokenResult | null>(null);
  const [savedToken, setSavedToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState({ total: 0, done: 0, pending: 0 });

  useEffect(() => {
    loadExpoPushToken().then((saved) => {
      if (saved?.token) setSavedToken(saved.token);
    });

    const user = auth.currentUser;
    if (user) {
      const q = query(collection(db, 'users', user.uid, 'todos'));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const total = snapshot.docs.length;
        const done = snapshot.docs.filter(d => d.data().done === true).length;
        const pending = total - done;
        setStats({ total, done, pending });
      });
      return unsubscribe;
    }
  }, []);

  const tokenToCopy = result?.token ?? savedToken;

  const onRefreshToken = async () => {
    setIsLoading(true);
    try {
      const next = await registerForPushNotifications();
      setResult(next as any);
      if (next.token) {
        setSavedToken(next.token);
        await saveExpoPushToken(next as any);
        const user = auth.currentUser;
        if (user) {
          await setDoc(doc(db, 'users', user.uid), { expoPushToken: next.token }, { merge: true });
        }
        Alert.alert('Berhasil', 'Token push diperbarui.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const onCopy = async () => {
    if (!tokenToCopy) return;
    await Clipboard.setStringAsync(tokenToCopy);
    Alert.alert('Disalin', 'Token berhasil disalin.');
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ThemedText type="title" style={styles.headerTitle}>Explorer 🌸</ThemedText>

        <ThemedText style={styles.sectionTitle}>Ringkasan Catatan</ThemedText>
        
        {/* STATS CARD YANG SUDAH DIPERBAIKI */}
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: '#fff' }]}>
            <ThemedText style={styles.statLabel}>Total</ThemedText>
            <ThemedText style={styles.statNumber}>{stats.total}</ThemedText>
          </View>

          <View style={[styles.statCard, { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0', borderWidth: 1 }]}>
            <ThemedText style={[styles.statLabel, { color: '#166534' }]}>Selesai</ThemedText>
            <ThemedText style={[styles.statNumber, { color: '#15803d' }]}>{stats.done}</ThemedText>
          </View>

          <View style={[styles.statCard, { backgroundColor: '#fff1f2', borderColor: '#fecdd3', borderWidth: 1 }]}>
            <ThemedText style={[styles.statLabel, { color: '#9f1239' }]}>Belum</ThemedText>
            <ThemedText style={[styles.statNumber, { color: '#be123c' }]}>{stats.pending}</ThemedText>
          </View>
        </View>

        <ThemedText style={styles.sectionTitle}>System Info</ThemedText>
        <View style={styles.tokenCard}>
          <View style={styles.cardHeader}>
            <ThemedText style={styles.tokenLabel}>Expo Push Token</ThemedText>
            <View style={styles.actionsRow}>
              <Pressable style={styles.btn} onPress={onRefreshToken} disabled={isLoading}>
                <ThemedText style={styles.btnText}>{isLoading ? '...' : 'Refresh'}</ThemedText>
              </Pressable>
              <Pressable style={styles.btn} onPress={onCopy} disabled={!tokenToCopy}>
                <ThemedText style={styles.btnText}>Copy</ThemedText>
              </Pressable>
            </View>
          </View>
          <ThemedText style={styles.tokenText} numberOfLines={2}>
            {tokenToCopy ?? 'Belum ada token'}
          </ThemedText>
        </View>

        <ThemedText style={styles.helpText}>
          Pantau aktivitas sistem dan statistik tugas harianmu dengan mudah di sini.
        </ThemedText>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff1f2' },
  content: { padding: 20, gap: 15 },
  headerTitle: { color: '#881337', marginTop: 40, fontWeight: '800' },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#fb7185', marginTop: 15, marginBottom: 5 },
  
  // Perbaikan Stats Row
  statsRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    width: '100%',
    gap: 10 
  },
  statCard: { 
    flex: 1, 
    paddingVertical: 20, 
    paddingHorizontal: 10,
    borderRadius: 20, 
    alignItems: 'center', 
    justifyContent: 'center',
    // Shadow agar card kelihatan timbul
    elevation: 4,
    shadowColor: '#fb7185',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  statLabel: { fontSize: 12, color: '#e11d48', fontWeight: '700', marginBottom: 5 },
  statNumber: { fontSize: 26, fontWeight: '900', color: '#881337' },

  // Perbaikan Token Card
  tokenCard: { 
    padding: 20, 
    backgroundColor: '#fff', 
    borderRadius: 24, 
    borderWidth: 1, 
    borderColor: '#fecdd3',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.05,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  tokenLabel: { fontSize: 15, fontWeight: 'bold', color: '#881337' },
  actionsRow: { flexDirection: 'row', gap: 8 },
  btn: { backgroundColor: '#fb7185', borderRadius: 10, paddingVertical: 8, paddingHorizontal: 15 },
  btnText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  tokenText: { fontSize: 11, color: '#94a3b8', lineHeight: 16, backgroundColor: '#f8fafc', padding: 10, borderRadius: 10, overflow: 'hidden' },
  helpText: { fontSize: 12, color: '#fda4af', textAlign: 'center', marginTop: 30, lineHeight: 20 },
});