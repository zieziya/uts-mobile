import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

type WeatherApiResponse = {
  location: { name: string; country: string; localtime: string; };
  current: {
    temp_c: number;
    feelslike_c: number;
    humidity: number;
    wind_kph: number;
    uv: number;
    condition: { text: string; icon: string; };
  };
};

const API_KEY = 'ace748b92ef04dabbdf232232243009';
const BASE_URL = 'http://api.weatherapi.com/v1/current.json';

export default function WeatherScreen() {
  const [query, setQuery] = useState('Bandung');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [weather, setWeather] = useState<WeatherApiResponse | null>(null);

  const fetchWeather = async () => {
    if (!query.trim()) return;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await fetch(`${BASE_URL}?key=${API_KEY}&q=${encodeURIComponent(query)}&aqi=no`);
      const json = await response.json();
      if (!response.ok) throw new Error(json?.error?.message || 'Gagal ambil data');
      setWeather(json);
    } catch (error: any) {
      setErrorMessage(error.message);
      setWeather(null);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ThemedText type="title" style={styles.headerTitle}>Weather ☁️</ThemedText>
        
        <View style={styles.searchRow}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Cari kota..."
            placeholderTextColor="#fda4af"
            style={styles.input}
          />
          <Pressable style={styles.button} onPress={fetchWeather} disabled={isLoading}>
            {isLoading ? <ActivityIndicator color="#fff" /> : <ThemedText style={styles.buttonText}>Cek</ThemedText>}
          </Pressable>
        </View>

        {weather && (
          <View style={styles.weatherCard}>
            {/* TULISAN RATA KIRI SEMUA */}
            <View style={styles.infoWrapper}>
              <ThemedText style={styles.locationText}>
                {weather.location.name}, {weather.location.country}
              </ThemedText>
              
              <ThemedText style={styles.metaText}>
                {weather.location.localtime}
              </ThemedText>

              <View style={styles.tempRow}>
                <ThemedText style={styles.tempMain}>
                  {Math.round(weather.current.temp_c)}°C
                </ThemedText>
                {/* Gambar ditaruh di sebelah angka suhu, tapi tetap dalam kontrol rata kiri */}
                <Image 
                  source={{ uri: `https:${weather.current.condition.icon}` }} 
                  style={styles.weatherIcon} 
                />
              </View>

              <ThemedText style={styles.conditionText}>
                {weather.current.condition.text}
              </ThemedText>
            </View>

            <View style={styles.divider} />

            <View style={styles.grid}>
              <View style={styles.gridItem}>
                <ThemedText style={styles.gridLabel}>Terasa</ThemedText>
                <ThemedText style={styles.gridValue}>{weather.current.feelslike_c}°C</ThemedText>
              </View>
              <View style={styles.gridItem}>
                <ThemedText style={styles.gridLabel}>Lembap</ThemedText>
                <ThemedText style={styles.gridValue}>{weather.current.humidity}%</ThemedText>
              </View>
              <View style={styles.gridItem}>
                <ThemedText style={styles.gridLabel}>Angin</ThemedText>
                <ThemedText style={styles.gridValue}>{weather.current.wind_kph} km/h</ThemedText>
              </View>
              <View style={styles.gridItem}>
                <ThemedText style={styles.gridLabel}>UV Index</ThemedText>
                <ThemedText style={styles.gridValue}>{weather.current.uv}</ThemedText>
              </View>
            </View>
          </View>
        )}

        {errorMessage && <ThemedText style={styles.errorText}>⚠️ {errorMessage}</ThemedText>}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff1f2' },
  content: { padding: 20, gap: 16 },
  headerTitle: { color: '#881337', marginTop: 40, textAlign: 'left' },
  searchRow: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 15,
    height: 45,
    borderWidth: 1,
    borderColor: '#fecdd3',
    color: '#881337',
  },
  button: {
    backgroundColor: '#fb7185',
    borderRadius: 12,
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  buttonText: { color: '#fff', fontWeight: 'bold' },
  
  weatherCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#fecdd3',
  },
  infoWrapper: {
    alignItems: 'flex-start', // MEMASTIKAN SEMUA RATA KIRI
    width: '100%',
  },
  locationText: { 
    fontSize: 20, 
    fontWeight: 'bold', 
    color: '#881337',
    textAlign: 'left' 
  },
  metaText: { 
    fontSize: 13, 
    color: '#fda4af', 
    marginBottom: 10,
    textAlign: 'left' 
  },
  tempRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tempMain: { 
    fontSize: 56, 
    fontWeight: '800', 
    color: '#e11d48',
  },
  weatherIcon: { 
    width: 60, 
    height: 60,
  },
  conditionText: { 
    fontSize: 18, 
    color: '#fb7185', 
    fontWeight: '600',
    textAlign: 'left',
    marginTop: -5,
  },
  
  divider: { 
    height: 1, 
    backgroundColor: '#fff1f2', 
    marginVertical: 20,
    width: '100%' 
  },
  
  grid: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    justifyContent: 'space-between',
    gap: 10 
  },
  gridItem: {
    width: '48%',
    backgroundColor: '#fff1f2',
    padding: 12,
    borderRadius: 12,
    alignItems: 'flex-start', // GRID JUGA RATA KIRI
  },
  gridLabel: { fontSize: 11, color: '#fb7185', marginBottom: 2 },
  gridValue: { fontSize: 15, fontWeight: '700', color: '#881337' },
  errorText: { textAlign: 'left', color: '#be123c', marginTop: 10, paddingLeft: 10 },
});