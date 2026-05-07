import { useRouter } from 'expo-router';
import { signOut } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
} from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { auth, db } from '@/lib/firebase';
import { scheduleLocalNotification } from '@/lib/notifications';

interface Todo {
  id: string;
  text: string;
  done: boolean;
  deadline: number;
}

export default function HomeScreen() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [todos, setTodos] = useState<Todo[]>([]);
  
  const [modalVisible, setModalVisible] = useState(false);
  const [todoText, setTodoText] = useState('');
  const [deadline, setDeadline] = useState(new Date());
  const [showPicker, setShowPicker] = useState<'date' | 'time' | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (!user) { router.replace('/login'); return; }
      setUserId(user.uid);
    });
    return unsubscribe;
  }, []);

  // Realtime Data Listener
  useEffect(() => {
    if (!userId) return;
    const q = query(collection(db, 'users', userId, 'todos'), orderBy('deadline', 'asc'));
    return onSnapshot(q, (snap) => {
      setTodos(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Todo, 'id'>) })));
    });
  }, [userId]);

  // Handler Simpan (VERSI INSTAN)
  const handleSaveTodo = () => {
    if (!todoText.trim() || !userId) return;

    const targetTime = deadline.getTime();
    const todoData = { text: todoText, deadline: targetTime };
    const isEdit = !!editingId;
    const currentId = editingId;

    // --- 1. PAKSA TUTUP MODAL DULUAN ---
    setModalVisible(false);
    
    // Simpan data lama untuk notifikasi sebelum di-reset
    const taskTitle = todoText;

    // --- 2. RESET FORM ---
    resetForm();

    // --- 3. PROSES FIREBASE DI BACKGROUND (Tanpa Await) ---
    try {
      if (isEdit && currentId) {
        updateDoc(doc(db, 'users', userId, 'todos', currentId), todoData);
      } else {
        addDoc(collection(db, 'users', userId, 'todos'), { 
          ...todoData, done: false, createdAt: Date.now() 
        });
      }

      // --- 4. NOTIFIKASI (Tanpa Await) ---
      if (Platform.OS !== 'web') {
        const seconds = Math.floor((targetTime - Date.now()) / 1000);
        scheduleLocalNotification(
          seconds > 0 ? '🌸 Rencana!' : '✅ Dicatat',
          taskTitle,
          seconds > 0 ? { seconds } : undefined
        );
      }
    } catch (e) {
      console.error("Firebase Error:", e);
    }
  };

  const resetForm = () => {
    setTodoText('');
    setEditingId(null);
    setDeadline(new Date());
    setShowPicker(null);
  };

  const closeModal = () => {
    setModalVisible(false);
    resetForm();
  };

  return (
    <ThemedView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <ThemedText style={styles.subtitle}>Daily Plan</ThemedText>
          <ThemedText type="title" style={styles.title}>Pink Planner 🎀</ThemedText>
        </View>
        <Pressable onPress={() => signOut(auth)} style={styles.logoutBtn}>
          <ThemedText style={styles.logoutTxt}>Logout</ThemedText>
        </Pressable>
      </View>

      {/* List */}
      <FlatList
        data={todos}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
        renderItem={({ item }) => (
          <View style={[styles.card, item.done && { opacity: 0.5 }]}>
            <Pressable 
              style={styles.cardInfo} 
              onPress={() => updateDoc(doc(db, 'users', userId!, 'todos', item.id), { done: !item.done })}
            >
              <View style={[styles.check, item.done && styles.checkActive]}>
                {item.done && <ThemedText style={{color:'#fff', fontSize: 10}}>✓</ThemedText>}
              </View>
              <View style={{ flex: 1 }}>
                <ThemedText style={[styles.todoTitle, item.done && { textDecorationLine: 'line-through' }]}>
                  {item.text}
                </ThemedText>
                <ThemedText style={styles.todoTime}>
                  ⏰ {new Date(item.deadline).toLocaleString('id-ID')}
                </ThemedText>
              </View>
            </Pressable>
            <View style={styles.actions}>
              <Pressable 
                style={styles.actionBtn} 
                onPress={() => { setEditingId(item.id); setTodoText(item.text); setDeadline(new Date(item.deadline)); setModalVisible(true); }}
              >
                <ThemedText style={{color: '#fb7185'}}>✎</ThemedText>
              </Pressable>
              <Pressable 
                style={styles.actionBtn} 
                onPress={() => deleteDoc(doc(db, 'users', userId!, 'todos', item.id))}
              >
                <ThemedText style={{color: '#f43f5e'}}>✕</ThemedText>
              </Pressable>
            </View>
          </View>
        )}
      />

      {/* Floating Button */}
      <Pressable style={styles.fab} onPress={() => setModalVisible(true)}>
        <ThemedText style={styles.fabIcon}>+</ThemedText>
      </Pressable>

      {/* Modal Sheet */}
      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={closeModal}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable style={styles.backdrop} onPress={closeModal} />
          <View style={styles.sheet}>
            <ThemedText style={styles.sheetTitle}>{editingId ? 'Ubah Rencana' : 'Rencana Baru'}</ThemedText>
            
            <TextInput 
              style={styles.input} 
              value={todoText} 
              onChangeText={setTodoText} 
              placeholder="Apa rencanamu?" 
              placeholderTextColor="#fda4af"
            />
            
            <View style={styles.pickerContainer}>
              <Pressable style={styles.pickerBox} onPress={() => setShowPicker('date')}>
                <ThemedText style={styles.pickerText}>📅 {deadline.toLocaleDateString('id-ID')}</ThemedText>
              </Pressable>
              <Pressable style={styles.pickerBox} onPress={() => setShowPicker('time')}>
                <ThemedText style={styles.pickerText}>
                  🕒 {deadline.getHours().toString().padStart(2, '0')}:{deadline.getMinutes().toString().padStart(2, '0')}
                </ThemedText>
              </Pressable>
            </View>

            {showPicker && (
              <DateTimePicker 
                value={deadline} 
                mode={showPicker} 
                is24Hour={true} 
                onChange={(e, d) => { setShowPicker(null); if(d) setDeadline(d); }} 
              />
            )}

            <Pressable style={styles.saveBtn} onPress={handleSaveTodo}>
              <ThemedText style={styles.saveBtnText}>Simpan Rencana 🌸</ThemedText>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff1f2' },
  header: { paddingTop: 60, padding: 25, backgroundColor: '#fff', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomLeftRadius: 30, borderBottomRightRadius: 30, elevation: 2 },
  subtitle: { fontSize: 10, color: '#fb7185', fontWeight: 'bold', textTransform: 'uppercase' },
  title: { color: '#881337', fontSize: 24, fontWeight: '800' },
  logoutBtn: { padding: 8, backgroundColor: '#fff1f2', borderRadius: 12 },
  logoutTxt: { color: '#fb7185', fontSize: 12, fontWeight: 'bold' },
  card: { backgroundColor: '#fff', padding: 18, borderRadius: 24, marginBottom: 12, flexDirection: 'row', alignItems: 'center', elevation: 3, shadowColor: '#fb7185', shadowOpacity: 0.1, shadowRadius: 5 },
  cardInfo: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  check: { width: 24, height: 24, borderRadius: 8, borderWidth: 2, borderColor: '#fecdd3', marginRight: 15, alignItems: 'center', justifyContent: 'center' },
  checkActive: { backgroundColor: '#fb7185', borderColor: '#fb7185' },
  todoTitle: { fontSize: 16, color: '#4c0519', fontWeight: '700' },
  todoTime: { fontSize: 11, color: '#94a3b8', marginTop: 4 },
  actions: { flexDirection: 'row', gap: 10 },
  actionBtn: { width: 36, height: 36, backgroundColor: '#fff1f2', borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  fab: { position: 'absolute', bottom: 30, right: 25, width: 60, height: 60, borderRadius: 20, backgroundColor: '#fb7185', alignItems: 'center', justifyContent: 'center', elevation: 8, shadowColor: '#fb7185', shadowOpacity: 0.3, shadowRadius: 10 },
  fabIcon: { color: '#fff', fontSize: 32 },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(136, 19, 55, 0.2)' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 35, borderTopRightRadius: 35, padding: 25, paddingBottom: 50, elevation: 10 },
  sheetTitle: { fontSize: 20, fontWeight: '800', color: '#881337', marginBottom: 25, textAlign: 'center' },
  input: { backgroundColor: '#fff1f2', padding: 15, borderRadius: 15, marginBottom: 20, color: '#881337', fontSize: 16 },
  pickerContainer: { flexDirection: 'row', gap: 10, marginBottom: 25 },
  pickerBox: { flex: 1, padding: 12, backgroundColor: '#fff1f2', borderRadius: 12, alignItems: 'center' },
  pickerText: { color: '#881337', fontWeight: '700', fontSize: 14 },
  saveBtn: { backgroundColor: '#fb7185', padding: 20, borderRadius: 20, alignItems: 'center' },
  saveBtnText: { color: '#fff', fontWeight: '800', fontSize: 16 }
});