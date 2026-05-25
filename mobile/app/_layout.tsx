import { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import Toast from 'react-native-toast-message';

import '../global.css';
import { useAuthStore } from '../src/store/authStore';
import { useLanguageStore } from '../src/store/languageStore';
import { storage } from '../src/utils/storage';
import api from '../src/services/api';
import { colors } from '../src/theme/colors';

SplashScreen.preventAutoHideAsync();

// Auth guard hook — redirects unauthenticated users to login
function useAuthGuard() {
  const { isAuthenticated, isLoading } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!isAuthenticated && !inAuthGroup) {
      // Not logged in, not on an auth screen → send to login
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup) {
      // Logged in but on an auth screen → send to home
      router.replace('/(tabs)/home');
    }
  }, [isAuthenticated, isLoading, segments]);
}

function RootLayoutContent() {
  const { isLoading } = useAuthStore();
  useAuthGuard();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color={colors.primary.default} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
      <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
      <Stack.Screen name="chat/[id]" options={{ presentation: 'card', animation: 'slide_from_right' }} />
      <Stack.Screen name="listing/[id]" options={{ presentation: 'card', animation: 'slide_from_right' }} />
      <Stack.Screen name="search" options={{ presentation: 'card', animation: 'slide_from_right' }} />
      <Stack.Screen name="settings" options={{ presentation: 'card', animation: 'slide_from_right' }} />
      <Stack.Screen name="edit-profile" options={{ presentation: 'card', animation: 'slide_from_right' }} />
      <Stack.Screen name="wallet" options={{ presentation: 'card', animation: 'slide_from_right' }} />
      <Stack.Screen name="saved" options={{ presentation: 'card', animation: 'slide_from_right' }} />
      <Stack.Screen name="history" options={{ presentation: 'card', animation: 'slide_from_right' }} />
      <Stack.Screen name="help" options={{ presentation: 'card', animation: 'slide_from_right' }} />
      <Stack.Screen name="review/[id]" options={{ presentation: 'card', animation: 'slide_from_right' }} />
    </Stack>
  );
}

export default function RootLayout() {
  const { setUser, setLoading } = useAuthStore();
  const { loadLanguage } = useLanguageStore();

  const [fontsLoaded] = useFonts({
    'Inter-Regular': require('../assets/fonts/Inter-Regular.ttf'),
    'Inter-Medium': require('../assets/fonts/Inter-Medium.ttf'),
    'Inter-SemiBold': require('../assets/fonts/Inter-SemiBold.ttf'),
    'Inter-Bold': require('../assets/fonts/Inter-Bold.ttf'),
  });

  useEffect(() => {
    loadLanguage();
    const checkAuth = async () => {
      try {
        const token = await storage.getItem('accessToken');
        if (token) {
          const { data } = await api.get('/auth/me');
          setUser(data.data.user);
        } else {
          setUser(null);
        }
      } catch (error) {
        // Token invalid or expired — clear and logout
        await storage.deleteItem('accessToken');
        await storage.deleteItem('refreshToken');
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, []);

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <>
      <StatusBar style="dark" />
      <RootLayoutContent />
      <Toast />
    </>
  );
}
