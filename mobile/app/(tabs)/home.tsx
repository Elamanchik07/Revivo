import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, Image,
  ActivityIndicator, Dimensions, RefreshControl, Platform
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Ionicons } from '@expo/vector-icons';

import api from '../../src/services/api';
import { ENDPOINTS } from '../../src/constants/api';
import { colors } from '../../src/theme/colors';
import { useLanguageStore } from '../../src/store/languageStore';
import { useAuthStore } from '../../src/store/authStore';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH * 0.42;

const CATEGORY_ICONS: Record<string, string> = {
  'Путешествия': 'airplane-outline',
  'Билеты': 'ticket-outline',
  'Фитнес': 'fitness-outline',
  'Отели': 'bed-outline',
  'Электроника': 'phone-portrait-outline',
  'Гейминг': 'game-controller-outline',
  'Подписки': 'card-outline',
  'Обучение': 'school-outline',
  'Мероприятия': 'calendar-outline',
  'Другое': 'grid-outline',
  // fallbacks for English names
  'Travel': 'airplane-outline',
  'Tickets': 'ticket-outline',
  'Fitness': 'fitness-outline',
  'Hotels': 'bed-outline',
};



export default function HomeScreen() {
  const router = useRouter();
  const { t } = useLanguageStore();
  const { isAuthenticated } = useAuthStore();

  const TRUST_BADGES = [
    { icon: 'shield-checkmark-outline', label: t('home.trust.payments') },
    { icon: 'swap-horizontal-outline', label: t('home.trust.transfers') },
    { icon: 'headset-outline', label: t('home.trust.support') },
    { icon: 'people-outline', label: t('home.trust.community') },
  ];
  const [categories, setCategories] = useState<any[]>([]);
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const [catRes, listRes] = await Promise.all([
        api.get(ENDPOINTS.LISTINGS.CATEGORIES),
        api.get(ENDPOINTS.LISTINGS.TRENDING),
      ]);
      setCategories(catRes.data.data.categories || []);
      setListings(listRes.data.data.listings || []);
    } catch (error) {
      console.error('Ошибка загрузки данных:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    if (isAuthenticated) {
      registerForPushNotificationsAsync();
    }
  }, [isAuthenticated]);

  const registerForPushNotificationsAsync = async () => {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }

    if (Device.isDevice) {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== 'granted') {
        return;
      }
      try {
        const tokenData = await Notifications.getExpoPushTokenAsync();
        await api.put(ENDPOINTS.USERS.PROFILE + '/fcm-token', { token: tokenData.data });
      } catch (e) {
        // Push notifications might not be configured — ignore silently in dev
        console.warn('Push token registration skipped:', e);
      }
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, []);

  const getDiscount = (original: number, current: number) => {
    if (!original || original <= current) return 0;
    return Math.round(((original - current) / original) * 100);
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF' }}>
        <ActivityIndicator size="large" color={colors.primary.default} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary.default} />}
      >
        {/* ── КРАСНАЯ ШАПКА ─────────────────────────── */}
        <View style={{
          backgroundColor: colors.primary.default,
          paddingTop: 50, paddingBottom: 20, paddingHorizontal: 20,
          borderBottomLeftRadius: 24, borderBottomRightRadius: 24,
        }}>
          <Text style={{
            fontFamily: 'Inter-Bold', fontSize: 26, color: '#FFFFFF',
            letterSpacing: 1, marginBottom: 16,
          }}>REVIVO</Text>

          <TouchableOpacity
            onPress={() => router.push('/search' as any)}
            style={{
              backgroundColor: '#FFFFFF', borderRadius: 12,
              flexDirection: 'row', alignItems: 'center',
              paddingHorizontal: 14, paddingVertical: 12,
            }}
          >
            <Ionicons name="search" size={20} color={colors.text.muted} />
            <Text style={{
              fontFamily: 'Inter-Regular', fontSize: 14, color: colors.text.muted,
              marginLeft: 10, flex: 1,
            }}>{t('home.search')}</Text>
          </TouchableOpacity>
        </View>

        {/* ── КАТЕГОРИИ ─────────────────────────────── */}
        <ScrollView
          horizontal showsHorizontalScrollIndicator={false}
          style={{ marginTop: 20 }}
          contentContainerStyle={{ paddingHorizontal: 16 }}
        >
          {categories.slice(0, 4).map((cat: any) => (
            <TouchableOpacity
              key={cat._id}
              onPress={() => router.push(`/search?category=${cat._id}` as any)}
              style={{ alignItems: 'center', marginRight: 20, width: 68 }}
            >
              <View style={{
                width: 60, height: 60, borderRadius: 30,
                backgroundColor: '#FEE2E2', justifyContent: 'center', alignItems: 'center',
                marginBottom: 8,
              }}>
                <Ionicons name={(CATEGORY_ICONS[cat.name] || 'grid-outline') as any} size={26} color={colors.primary.default} />
              </View>
              <Text style={{
                fontFamily: 'Inter-Medium', fontSize: 12, color: colors.text.primary,
                textAlign: 'center',
              }} numberOfLines={1}>{cat.name}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            onPress={() => router.push('/search' as any)}
            style={{ alignItems: 'center', marginRight: 16, width: 68 }}
          >
            <View style={{
              width: 60, height: 60, borderRadius: 30,
              backgroundColor: '#FEE2E2', justifyContent: 'center', alignItems: 'center',
              marginBottom: 8,
            }}>
              <Ionicons name="grid-outline" size={26} color={colors.primary.default} />
            </View>
            <Text style={{
              fontFamily: 'Inter-Medium', fontSize: 12, color: colors.text.primary,
              textAlign: 'center',
            }} numberOfLines={2}>{t('home.allCategories')}</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* ── ПРОМО БАННЕР ──────────────────────────── */}
        <View style={{
          marginHorizontal: 16, marginTop: 20,
          backgroundColor: '#FEE2E2', borderRadius: 20, padding: 24,
          flexDirection: 'row', alignItems: 'center', overflow: 'hidden',
        }}>
          <View style={{ flex: 1 }}>
            <Text style={{
              fontFamily: 'Inter-Bold', fontSize: 22, color: colors.text.primary,
              lineHeight: 28, marginBottom: 8,
            }}>{t('home.promo.title')}</Text>
            <Text style={{
              fontFamily: 'Inter-Regular', fontSize: 13, color: colors.text.secondary,
              lineHeight: 18, marginBottom: 16,
            }}>{t('home.promo.subtitle')}</Text>
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/sell' as any)}
              style={{
                backgroundColor: colors.primary.default, borderRadius: 10,
                paddingVertical: 10, paddingHorizontal: 18, alignSelf: 'flex-start',
              }}
            >
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 13, color: '#FFFFFF' }}>
                {t('home.promo.button')}
              </Text>
            </TouchableOpacity>
          </View>
          <View style={{
            width: 120, height: 120, borderRadius: 20,
            backgroundColor: colors.primary.default,
            justifyContent: 'center', alignItems: 'center', marginLeft: 10,
          }}>
            <View style={{
              width: 80, height: 60, backgroundColor: '#FFFFFF',
              borderRadius: 14, justifyContent: 'center', alignItems: 'center',
            }}>
              <Text style={{ fontFamily: 'Inter-Bold', fontSize: 28, color: colors.primary.default }}>R</Text>
            </View>
          </View>
        </View>

        {/* ── ПОПУЛЯРНЫЕ ОБЪЯВЛЕНИЯ ─────────────────── */}
        <View style={{ marginTop: 24 }}>
          <View style={{
            flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
            paddingHorizontal: 16, marginBottom: 14,
          }}>
            <Text style={{ fontFamily: 'Inter-Bold', fontSize: 18, color: colors.text.primary }}>
              {t('home.popular')}
            </Text>
            <TouchableOpacity onPress={() => router.push('/search' as any)}>
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.primary.default }}>
                {t('home.seeAll')} {'›'}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
            {listings.map((item: any) => {
              const discount = getDiscount(item.originalPrice, item.price);
              const categoryName = typeof item.category === 'object' ? item.category?.name : '';
              return (
                <TouchableOpacity
                  key={item._id}
                  onPress={() => router.push(`/listing/${item._id}` as any)}
                  style={{
                    width: CARD_WIDTH, marginRight: 14, backgroundColor: '#FFFFFF',
                    borderRadius: 16, overflow: 'hidden',
                    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.08, shadowRadius: 8, elevation: 3,
                  }}
                >
                  <View style={{ position: 'relative' }}>
                    <Image
                      source={{ uri: item.images?.[0] || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400' }}
                      style={{ width: '100%', height: CARD_WIDTH * 0.7, borderTopLeftRadius: 16, borderTopRightRadius: 16 }}
                      resizeMode="cover"
                    />
                    {discount > 0 && (
                      <View style={{
                        position: 'absolute', top: 10, left: 10,
                        backgroundColor: colors.primary.default, borderRadius: 8,
                        paddingHorizontal: 8, paddingVertical: 4,
                      }}>
                        <Text style={{ fontFamily: 'Inter-Bold', fontSize: 11, color: '#FFFFFF' }}>-{discount}%</Text>
                      </View>
                    )}
                    {categoryName ? (
                      <View style={{
                        position: 'absolute', bottom: 10, left: 10,
                        backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 8,
                        paddingHorizontal: 8, paddingVertical: 4,
                        flexDirection: 'row', alignItems: 'center',
                      }}>
                        <Ionicons
                          name={(CATEGORY_ICONS[categoryName] || 'pricetag-outline') as any}
                          size={12} color={colors.primary.default}
                        />
                        <Text style={{
                          fontFamily: 'Inter-Medium', fontSize: 10, color: colors.text.primary, marginLeft: 4,
                        }}>{categoryName}</Text>
                      </View>
                    ) : null}
                  </View>
                  <View style={{ padding: 12 }}>
                    <Text style={{
                      fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.text.primary, marginBottom: 6,
                    }} numberOfLines={1}>{item.title}</Text>
                    {item.location?.city && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                        <Ionicons name="location-outline" size={12} color={colors.text.muted} />
                        <Text style={{
                          fontFamily: 'Inter-Regular', fontSize: 11, color: colors.text.muted, marginLeft: 4,
                        }} numberOfLines={1}>{item.location.city}</Text>
                      </View>
                    )}
                    <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 4 }}>
                      <Text style={{ fontFamily: 'Inter-Bold', fontSize: 17, color: colors.primary.default }}>
                        ${item.price}
                      </Text>
                      {item.originalPrice && item.originalPrice > item.price && (
                        <Text style={{
                          fontFamily: 'Inter-Regular', fontSize: 12, color: colors.text.muted,
                          textDecorationLine: 'line-through', marginLeft: 6,
                        }}>${item.originalPrice}</Text>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* ── ДОВЕРИЕ ───────────────────────────────── */}
        <View style={{
          flexDirection: 'row', justifyContent: 'space-around',
          paddingHorizontal: 16, paddingVertical: 24, marginTop: 20, marginBottom: 10,
        }}>
          {TRUST_BADGES.map((badge, idx) => (
            <View key={idx} style={{ alignItems: 'center', width: 80 }}>
              <View style={{
                width: 48, height: 48, borderRadius: 24,
                backgroundColor: '#FEE2E2', justifyContent: 'center', alignItems: 'center',
                marginBottom: 8,
              }}>
                <Ionicons name={badge.icon as any} size={22} color={colors.primary.default} />
              </View>
              <Text style={{
                fontFamily: 'Inter-Medium', fontSize: 10, color: colors.text.secondary,
                textAlign: 'center', lineHeight: 14,
              }}>{badge.label}</Text>
            </View>
          ))}
        </View>

        <View style={{ height: 90 }} />
      </ScrollView>
    </View>
  );
}
