import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';

export type PushTokenResult = {
  token: string | null;
  error?: string | null;
};
// Konfigurasi dasar
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/**
 * Fungsi kirim notifikasi/alarm
 * Menggunakan 'as any' untuk bypass error Priority pada TypeScript
 */
export async function scheduleLocalNotification(
  title: string,
  body: string,
  trigger: any = null
) {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: true,
        priority: (Notifications.AndroidImportance?.MAX ?? 4) as any,
        color: '#fb7185',
      },
      trigger,
    });
  } catch (error) {
    console.error("Notif Error:", error);
  }
}

/**
 * Registrasi Token & Channel Android
 */
export async function registerForPushNotifications() {
  if (Platform.OS !== 'web' && !Device.isDevice) {
    return { token: null, error: 'Gunakan perangkat fisik' };
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return { token: null, error: 'Izin ditolak' };
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: (Notifications.AndroidImportance?.MAX ?? 4) as any,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#fb7185',
    });
  }

  try {
    const projectId = 
      Constants.easConfig?.projectId ?? 
      Constants.expoConfig?.extra?.eas?.projectId ?? 
      'e6c5ceaa-d8e8-48d2-8710-4f52a7665cf5';

    const token = await Notifications.getExpoPushTokenAsync({ projectId });
    return { token: token.data, error: null };
  } catch (e) {
    return { token: null, error: String(e) };
  }
}