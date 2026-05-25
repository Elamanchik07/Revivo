import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, Image,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

import api from '../../src/services/api';
import { ENDPOINTS } from '../../src/constants/api';
import { colors } from '../../src/theme/colors';
import { useAuthStore } from '../../src/store/authStore';
import { useLanguageStore } from '../../src/store/languageStore';

const STATUS_COLORS: Record<string, string> = {
  active: '#10B981',
  sold: '#6B7280',
  expired: '#F59E0B',
  draft: '#3B82F6',
};

export default function MyListingsScreen() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const { t } = useLanguageStore();
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');

  const FILTERS = [
    { value: 'all', label: t('listings.all') },
    { value: 'active', label: t('listings.active') },
    { value: 'sold', label: t('listings.sold') },
    { value: 'expired', label: t('listings.expired') },
  ];

  const fetchListings = async () => {
    if (!isAuthenticated) { setLoading(false); return; }
    try {
      const params = activeFilter !== 'all' ? `?status=${activeFilter}` : '';
      const res = await api.get(`${ENDPOINTS.LISTINGS.MY}${params}`);
      setListings(res.data.data.listings || []);
    } catch (error) {
      console.error('Failed to fetch listings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchListings();
  }, [activeFilter, isAuthenticated]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchListings();
    setRefreshing(false);
  }, [activeFilter]);

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`${ENDPOINTS.LISTINGS.BASE}/${id}`);
      setListings(prev => prev.filter(l => l._id !== id));
      Toast.show({ type: 'success', text1: t('listings.deleted') });
    } catch (e) {
      Toast.show({ type: 'error', text1: 'Failed to delete' });
    }
  };

  if (!isAuthenticated) {
    return (
      <View style={{ flex: 1, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 }}>
        <Ionicons name="lock-closed-outline" size={60} color={colors.border.dark} />
        <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 18, color: colors.text.primary, marginTop: 16, textAlign: 'center' }}>{t('listings.loginToSee')}</Text>
        <TouchableOpacity
          onPress={() => router.push('/(auth)/login' as any)}
          style={{ backgroundColor: colors.primary.default, borderRadius: 14, paddingVertical: 14, paddingHorizontal: 32, marginTop: 20 }}
        >
          <Text style={{ fontFamily: 'Inter-Bold', fontSize: 15, color: '#FFF' }}>{t('common.login')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      {/* Header */}
      <View style={{ paddingTop: 56, paddingBottom: 12, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' }}>
        <Text style={{ fontFamily: 'Inter-Bold', fontSize: 24, color: colors.text.primary }}>{t('listings.title')}</Text>
      </View>

      {/* Filter Tabs */}
      <View style={{ flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12, gap: 8 }}>
        {FILTERS.map(f => (
          <TouchableOpacity
            key={f.value}
            onPress={() => { setActiveFilter(f.value); setLoading(true); }}
            style={{
              paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
              backgroundColor: activeFilter === f.value ? colors.primary.default : '#F3F4F6',
            }}
          >
            <Text style={{
              fontFamily: 'Inter-Medium', fontSize: 13,
              color: activeFilter === f.value ? '#FFF' : colors.text.secondary,
            }}>{f.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={colors.primary.default} />
        </View>
      ) : listings.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 }}>
          <Ionicons name="pricetag-outline" size={80} color={colors.border.dark} />
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 18, color: colors.text.primary, marginTop: 16, textAlign: 'center' }}>{t('listings.empty')}</Text>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.text.secondary, marginTop: 8, textAlign: 'center' }}>
            {t('listings.emptySub')}
          </Text>
        </View>
      ) : (
        <FlatList
          data={listings}
          keyExtractor={item => item._id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary.default} />}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => router.push(`/listing/${item._id}` as any)}
              style={{
                flexDirection: 'row', backgroundColor: '#FFF', borderRadius: 16,
                marginBottom: 12, overflow: 'hidden',
                shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
                borderWidth: 1, borderColor: '#F3F4F6',
              }}
            >
              {/* Image */}
              <Image
                source={{ uri: item.images?.[0] || 'https://via.placeholder.com/120' }}
                style={{ width: 110, height: 110 }}
                resizeMode="cover"
              />
              {/* Info */}
              <View style={{ flex: 1, padding: 12, justifyContent: 'space-between' }}>
                <View>
                  <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.text.primary }} numberOfLines={1}>{item.title}</Text>
                  <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.text.muted, marginTop: 4 }} numberOfLines={1}>
                    {item.category?.name || 'Uncategorized'}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontFamily: 'Inter-Bold', fontSize: 17, color: colors.primary.default }}>${item.price}</Text>
                  <View style={{
                    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8,
                    backgroundColor: `${STATUS_COLORS[item.status] || '#6B7280'}20`,
                  }}>
                    <Text style={{
                      fontFamily: 'Inter-Medium', fontSize: 11,
                      color: STATUS_COLORS[item.status] || '#6B7280',
                      textTransform: 'capitalize',
                    }}>{item.status}</Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}
