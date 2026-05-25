import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  FlatList, 
  Image, 
  ActivityIndicator, 
  Platform 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';

import api from '../src/services/api';
import { colors } from '../src/theme/colors';
import { useLanguageStore } from '../src/store/languageStore';
import { useAuthStore } from '../src/store/authStore';

interface PurchaseTransaction {
  _id: string;
  type: string;
  amount: number;
  currency: string;
  description: string;
  status: string;
  createdAt: string;
  relatedPayment?: {
    _id: string;
    status: 'pending' | 'processing' | 'escrow' | 'completed' | 'failed' | 'refunded' | 'cancelled';
    listing?: {
      _id: string;
      title: string;
      price: number;
      images?: string[];
      description?: string;
    };
  };
}

export default function HistoryScreen() {
  const router = useRouter();
  const { t, language } = useLanguageStore();
  const { isAuthenticated } = useAuthStore();

  const [purchases, setPurchases] = useState<PurchaseTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isAuthenticated) {
      fetchPurchases();
    } else {
      setLoading(false);
    }
  }, [isAuthenticated]);

  const fetchPurchases = async () => {
    try {
      setLoading(true);
      // Fetch transactions filtered by type=purchase
      const res = await api.get('/payments/transactions?type=purchase');
      if (res.data?.success) {
        setPurchases(res.data.data.transactions || []);
      }
    } catch (err: any) {
      console.error('Failed to fetch purchase history:', err?.response?.data || err.message);
      Toast.show({
        type: 'error',
        text1: language === 'ru' ? 'Ошибка загрузки истории' : 'Failed to load history',
        text2: err?.response?.data?.message || err.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const formatPurchaseDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString(language === 'ru' ? 'ru-RU' : 'en-US', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const getStatusBadge = (status: string) => {
    let text = status;
    let bgColor = '#F3F4F6';
    let textColor = colors.text.secondary;

    if (status === 'escrow') {
      text = language === 'ru' ? 'В депонировании' : 'In Escrow';
      bgColor = '#FEF3C7';
      textColor = '#D97706';
    } else if (status === 'completed') {
      text = language === 'ru' ? 'Завершено' : 'Completed';
      bgColor = colors.status.successLight;
      textColor = colors.status.success;
    } else if (status === 'refunded') {
      text = language === 'ru' ? 'Возвращено' : 'Refunded';
      bgColor = colors.status.infoLight;
      textColor = colors.status.info;
    } else if (status === 'cancelled') {
      text = language === 'ru' ? 'Отменено' : 'Cancelled';
      bgColor = colors.status.errorLight;
      textColor = colors.status.error;
    }

    return (
      <View style={{
        backgroundColor: bgColor,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        alignSelf: 'flex-start',
        marginTop: 6,
      }}>
        <Text style={{ fontFamily: 'Inter-Medium', fontSize: 11, color: textColor }}>
          {text}
        </Text>
      </View>
    );
  };

  const renderPurchaseItem = ({ item }: { item: PurchaseTransaction }) => {
    const listing = item.relatedPayment?.listing;
    const paymentStatus = item.relatedPayment?.status || 'completed';

    // Safe fallback if listing metadata is not populated or deleted
    const title = listing?.title || item.description || (language === 'ru' ? 'Покупка товара' : 'Purchased item');
    const imageUri = listing?.images?.[0] || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400';
    const price = listing?.price || Math.abs(item.amount);

    return (
      <TouchableOpacity
        onPress={() => {
          if (listing?._id) {
            router.push(`/listing/${listing._id}` as any);
          } else {
            Toast.show({
              type: 'info',
              text1: language === 'ru' ? 'Объявление недоступно' : 'Listing unavailable',
              text2: language === 'ru' ? 'Это объявление было удалено' : 'This listing has been deleted',
            });
          }
        }}
        style={{
          flexDirection: 'row',
          backgroundColor: '#FFFFFF',
          borderRadius: 16,
          padding: 12,
          marginBottom: 12,
          borderWidth: 1,
          borderColor: '#F3F4F6',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.03,
          shadowRadius: 6,
          elevation: 2,
        }}
      >
        <Image
          source={{ uri: imageUri }}
          style={{
            width: 72,
            height: 72,
            borderRadius: 12,
            backgroundColor: '#F3F4F6',
          }}
          resizeMode="cover"
        />

        <View style={{ flex: 1, marginLeft: 14, justifyContent: 'center' }}>
          <Text 
            style={{ 
              fontFamily: 'Inter-SemiBold', 
              fontSize: 15, 
              color: colors.text.primary 
            }} 
            numberOfLines={1}
          >
            {title}
          </Text>
          <Text 
            style={{ 
              fontFamily: 'Inter-Regular', 
              fontSize: 12, 
              color: colors.text.muted,
              marginTop: 4
            }}
          >
            {formatPurchaseDate(item.createdAt)}
          </Text>
          {getStatusBadge(paymentStatus)}
        </View>

        <View style={{ justifyContent: 'center', alignItems: 'flex-end', marginLeft: 8 }}>
          <Text style={{ fontFamily: 'Inter-Bold', fontSize: 16, color: colors.primary.default }}>
            ${price.toFixed(2)}
          </Text>
          <Ionicons name="chevron-forward" size={18} color={colors.text.muted} style={{ marginTop: 8 }} />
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
          {t('history.title')}
        </Text>
      </View>

      {/* Content */}
      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={colors.primary.default} />
        </View>
      ) : !isAuthenticated ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <Ionicons name="time-outline" size={64} color={colors.border.dark} />
          <Text style={{ fontFamily: 'Inter-Medium', fontSize: 16, color: colors.text.muted, marginTop: 16, textAlign: 'center' }}>
            {t('common.loginFirst')}
          </Text>
        </View>
      ) : (
        <FlatList
          data={purchases}
          keyExtractor={item => item._id}
          renderItem={renderPurchaseItem}
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', paddingTop: 80, paddingHorizontal: 20 }}>
              <Ionicons name="time-outline" size={60} color={colors.border.dark} />
              <Text style={{ fontFamily: 'Inter-Medium', fontSize: 15, color: colors.text.muted, marginTop: 16, textAlign: 'center' }}>
                {t('history.empty')}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}
