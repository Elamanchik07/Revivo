import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Image, ActivityIndicator, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

import api from '../src/services/api';
import { ENDPOINTS } from '../src/constants/api';
import { colors } from '../src/theme/colors';
import { useLanguageStore } from '../src/store/languageStore';
import { useAuthStore } from '../src/store/authStore';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = (SCREEN_WIDTH - 48) / 2;

export default function SavedScreen() {
  const router = useRouter();
  const { t } = useLanguageStore();
  const { isAuthenticated } = useAuthStore();
  
  const [savedListings, setSavedListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isAuthenticated) {
      fetchSaved();
    } else {
      setLoading(false);
    }
  }, [isAuthenticated]);

  const fetchSaved = async () => {
    try {
      const res = await api.get(ENDPOINTS.USERS.SAVED);
      setSavedListings(res.data.data.listings || []);
    } catch (e) {
      console.error('Failed to fetch saved listings');
    } finally {
      setLoading(false);
    }
  };

  const getDiscount = (original: number, current: number) => {
    if (!original || original <= current) return 0;
    return Math.round(((original - current) / original) * 100);
  };

  const renderItem = ({ item }: { item: any }) => {
    const discount = getDiscount(item.originalPrice, item.price);
    return (
      <TouchableOpacity
        onPress={() => router.push(`/listing/${item._id}` as any)}
        style={{
          width: CARD_WIDTH, marginBottom: 14,
          backgroundColor: '#FFF', borderRadius: 16, overflow: 'hidden',
          shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
        }}
      >
        <Image
          source={{ uri: item.images?.[0] || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400' }}
          style={{ width: '100%', height: CARD_WIDTH * 0.7, borderTopLeftRadius: 16, borderTopRightRadius: 16 }}
          resizeMode="cover"
        />
        {discount > 0 && (
          <View style={{
            position: 'absolute', top: 8, left: 8,
            backgroundColor: colors.primary.default, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 3,
          }}>
            <Text style={{ fontFamily: 'Inter-Bold', fontSize: 10, color: '#FFF' }}>-{discount}%</Text>
          </View>
        )}
        <View style={{ padding: 10 }}>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 13, color: colors.text.primary }} numberOfLines={1}>{item.title}</Text>
          {item.location?.city && (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
              <Ionicons name="location-outline" size={11} color={colors.text.muted} />
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 11, color: colors.text.muted, marginLeft: 3 }} numberOfLines={1}>{item.location.city}</Text>
            </View>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 6 }}>
            <Text style={{ fontFamily: 'Inter-Bold', fontSize: 16, color: colors.primary.default }}>${item.price}</Text>
            {item.originalPrice > item.price && (
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 11, color: colors.text.muted, textDecorationLine: 'line-through', marginLeft: 5 }}>${item.originalPrice}</Text>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      {/* Header */}
      <View style={{
        flexDirection: 'row', alignItems: 'center',
        paddingTop: 52, paddingBottom: 14, paddingHorizontal: 16,
        borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
        backgroundColor: '#FFF',
      }}>
        <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
          <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 18, color: colors.text.primary }}>
          {t('saved.title')}
        </Text>
      </View>

      {/* Content */}
      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={colors.primary.default} />
        </View>
      ) : !isAuthenticated ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <Ionicons name="heart-outline" size={64} color={colors.border.dark} />
          <Text style={{ fontFamily: 'Inter-Medium', fontSize: 16, color: colors.text.muted, marginTop: 16, textAlign: 'center' }}>
            {t('common.loginFirst')}
          </Text>
        </View>
      ) : (
        <FlatList
          data={savedListings}
          keyExtractor={item => item._id}
          renderItem={renderItem}
          numColumns={2}
          columnWrapperStyle={{ justifyContent: 'space-between', paddingHorizontal: 16 }}
          contentContainerStyle={{ paddingTop: 16, paddingBottom: 40 }}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', paddingTop: 80 }}>
              <Ionicons name="heart-dislike-outline" size={60} color={colors.border.dark} />
              <Text style={{ fontFamily: 'Inter-Medium', fontSize: 15, color: colors.text.muted, marginTop: 16, textAlign: 'center' }}>
                {t('saved.empty')}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}
