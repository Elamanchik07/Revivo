import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, Image,
  ActivityIndicator, Dimensions, Alert, Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

import api from '../../src/services/api';
import { ENDPOINTS } from '../../src/constants/api';
import { colors } from '../../src/theme/colors';
import { useAuthStore } from '../../src/store/authStore';
import { useLanguageStore } from '../../src/store/languageStore';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function ListingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  const { t } = useLanguageStore();

  const [listing, setListing] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [isFavorited, setIsFavorited] = useState(false);
  const [buying, setBuying] = useState(false);

  useEffect(() => {
    fetchListing();
  }, [id]);

  const fetchListing = async () => {
    try {
      const res = await api.get(`${ENDPOINTS.LISTINGS.BASE}/${id}`);
      setListing(res.data.data.listing);
      setIsFavorited(res.data.data.listing.isFavorited || false);
    } catch (error) {
      Toast.show({ type: 'error', text1: t('common.error') });
    } finally {
      setLoading(false);
    }
  };

  const toggleFavorite = async () => {
    if (!isAuthenticated) {
      Toast.show({ type: 'error', text1: t('common.loginFirst') });
      return;
    }
    try {
      const res = await api.post(`${ENDPOINTS.LISTINGS.BASE}/${id}/favorite`);
      setIsFavorited(res.data.data.isFavorited);
      Toast.show({ type: 'success', text1: res.data.message });
    } catch (e) { }
  };

  const handleBuyNow = async () => {
    if (!isAuthenticated) {
      Toast.show({ type: 'error', text1: t('detail.loginToBuy') });
      router.push('/(auth)/login' as any);
      return;
    }
    if (listing.seller?._id === user?._id) {
      Toast.show({ type: 'info', text1: t('detail.ownListing') });
      return;
    }

    setBuying(true);
    try {
      const res = await api.post(ENDPOINTS.PAYMENTS.INTENT, {
        listingId: listing._id,
        amount: listing.price,
        currency: listing.currency || 'usd',
      });

      Toast.show({
        type: 'success',
        text1: t('detail.paymentStarted'),
        text2: t('detail.paymentStartedSub'),
      });
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: t('detail.paymentFailed'),
        text2: error.response?.data?.error || '',
      });
    } finally {
      setBuying(false);
    }
  };

  const handleContactSeller = async () => {
    if (!isAuthenticated) {
      Toast.show({ type: 'error', text1: t('detail.loginToChat') });
      router.push('/(auth)/login' as any);
      return;
    }
    if (listing.seller?._id === user?._id) {
      Toast.show({ type: 'info', text1: t('detail.ownListing') });
      return;
    }

    try {
      const res = await api.post(ENDPOINTS.MESSAGES.CREATE, {
        participantId: listing.seller._id,
        listingId: listing._id,
      });
      const conversation = res.data.data.conversation;
      router.push(`/chat/${conversation._id}` as any);
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: t('detail.chatFailed'),
        text2: error.response?.data?.error || '',
      });
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF' }}>
        <ActivityIndicator size="large" color={colors.primary.default} />
      </View>
    );
  }

  if (!listing) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF' }}>
        <Ionicons name="alert-circle-outline" size={60} color={colors.text.muted} />
        <Text style={{ fontFamily: 'Inter-Medium', fontSize: 16, color: colors.text.muted, marginTop: 12 }}>{t('detail.notFound')}</Text>
      </View>
    );
  }

  const discount = listing.originalPrice && listing.originalPrice > listing.price
    ? Math.round(((listing.originalPrice - listing.price) / listing.originalPrice) * 100)
    : 0;

  const images = listing.images?.length > 0
    ? listing.images
    : ['https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800'];

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Image Gallery */}
        <View style={{ position: 'relative' }}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={(e) => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
              setActiveImage(idx);
            }}
            scrollEventThrottle={16}
          >
            {images.map((img: string, idx: number) => (
              <Image
                key={idx}
                source={{ uri: img }}
                style={{ width: SCREEN_WIDTH, height: SCREEN_WIDTH * 0.75 }}
                resizeMode="cover"
              />
            ))}
          </ScrollView>

          {/* Back Button */}
          <TouchableOpacity
            onPress={() => router.back()}
            style={{
              position: 'absolute', top: 50, left: 16,
              width: 40, height: 40, borderRadius: 20,
              backgroundColor: 'rgba(255,255,255,0.9)',
              justifyContent: 'center', alignItems: 'center',
            }}
          >
            <Ionicons name="arrow-back" size={22} color={colors.text.primary} />
          </TouchableOpacity>

          {/* Favorite + Share */}
          <View style={{ position: 'absolute', top: 50, right: 16, flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity
              onPress={toggleFavorite}
              style={{
                width: 40, height: 40, borderRadius: 20,
                backgroundColor: 'rgba(255,255,255,0.9)',
                justifyContent: 'center', alignItems: 'center',
              }}
            >
              <Ionicons name={isFavorited ? 'heart' : 'heart-outline'} size={22} color={isFavorited ? colors.primary.default : colors.text.primary} />
            </TouchableOpacity>
          </View>

          {/* Discount Badge */}
          {discount > 0 && (
            <View style={{
              position: 'absolute', top: 50, left: 64,
              backgroundColor: colors.primary.default, borderRadius: 8,
              paddingHorizontal: 10, paddingVertical: 5,
            }}>
              <Text style={{ fontFamily: 'Inter-Bold', fontSize: 13, color: '#FFF' }}>-{discount}% OFF</Text>
            </View>
          )}

          {/* Image Dots */}
          {images.length > 1 && (
            <View style={{
              position: 'absolute', bottom: 16,
              flexDirection: 'row', alignSelf: 'center',
            }}>
              {images.map((_: string, idx: number) => (
                <View
                  key={idx}
                  style={{
                    width: activeImage === idx ? 20 : 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: activeImage === idx ? colors.primary.default : 'rgba(255,255,255,0.6)',
                    marginHorizontal: 3,
                  }}
                />
              ))}
            </View>
          )}
        </View>

        {/* Content */}
        <View style={{ padding: 20 }}>
          {/* Category + Condition */}
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
            {listing.category?.name && (
              <View style={{
                backgroundColor: '#FEE2E2', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8,
              }}>
                <Text style={{ fontFamily: 'Inter-Medium', fontSize: 12, color: colors.primary.default }}>{listing.category.name}</Text>
              </View>
            )}
            {listing.condition && (
              <View style={{
                backgroundColor: '#DBEAFE', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8,
              }}>
                <Text style={{ fontFamily: 'Inter-Medium', fontSize: 12, color: '#3B82F6', textTransform: 'capitalize' }}>{listing.condition}</Text>
              </View>
            )}
          </View>

          {/* Title */}
          <Text style={{ fontFamily: 'Inter-Bold', fontSize: 24, color: colors.text.primary, marginBottom: 8, lineHeight: 30 }}>
            {listing.title}
          </Text>

          {/* Price */}
          <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: 16 }}>
            <Text style={{ fontFamily: 'Inter-Bold', fontSize: 28, color: colors.primary.default }}>${listing.price}</Text>
            {listing.originalPrice > listing.price && (
              <Text style={{
                fontFamily: 'Inter-Regular', fontSize: 16, color: colors.text.muted,
                textDecorationLine: 'line-through', marginLeft: 10,
              }}>${listing.originalPrice}</Text>
            )}
          </View>

          {/* Location */}
          {listing.location?.city && (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
              <Ionicons name="location-outline" size={16} color={colors.text.muted} />
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.text.secondary, marginLeft: 6 }}>
                {listing.location.city}{listing.location.country ? `, ${listing.location.country}` : ''}
              </Text>
            </View>
          )}

          {/* Divider */}
          <View style={{ height: 1, backgroundColor: '#F3F4F6', marginBottom: 16 }} />

          {/* Description */}
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 17, color: colors.text.primary, marginBottom: 10 }}>{t('detail.description')}</Text>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.text.secondary, lineHeight: 22, marginBottom: 20 }}>
            {listing.description || t('detail.noDescription')}
          </Text>

          {/* Divider */}
          <View style={{ height: 1, backgroundColor: '#F3F4F6', marginBottom: 16 }} />

          {/* Seller Info */}
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 17, color: colors.text.primary, marginBottom: 12 }}>{t('detail.seller')}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
            <View style={{
              width: 48, height: 48, borderRadius: 24,
              backgroundColor: '#FEE2E2', justifyContent: 'center', alignItems: 'center', marginRight: 12,
            }}>
              {listing.seller?.avatar ? (
                <Image source={{ uri: listing.seller.avatar }} style={{ width: 48, height: 48, borderRadius: 24 }} />
              ) : (
                <Text style={{ fontFamily: 'Inter-Bold', fontSize: 18, color: colors.primary.default }}>
                  {listing.seller?.firstName?.[0] || 'S'}
                </Text>
              )}
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.text.primary }}>
                  {listing.seller?.firstName} {listing.seller?.lastName}
                </Text>
                {listing.seller?.isVerified && (
                  <Ionicons name="checkmark-circle" size={16} color="#3B82F6" style={{ marginLeft: 6 }} />
                )}
              </View>
              {listing.seller?.stats?.rating > 0 && (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3 }}>
                  <Ionicons name="star" size={14} color="#F59E0B" />
                  <Text style={{ fontFamily: 'Inter-Medium', fontSize: 13, color: colors.text.secondary, marginLeft: 4 }}>
                    {listing.seller.stats.rating.toFixed(1)}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Stats */}
          <View style={{ flexDirection: 'row', gap: 16, marginBottom: 20 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="eye-outline" size={16} color={colors.text.muted} />
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.text.muted, marginLeft: 4 }}>
                {listing.stats?.views || 0} {t('detail.views')}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="heart-outline" size={16} color={colors.text.muted} />
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.text.muted, marginLeft: 4 }}>
                {listing.stats?.favorites || 0} {t('detail.favorites')}
              </Text>
            </View>
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Bottom Action Bar */}
      <View style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        flexDirection: 'row', padding: 16, gap: 8,
        backgroundColor: '#FFF',
        borderTopWidth: 1, borderTopColor: '#F3F4F6',
        paddingBottom: Platform.OS === 'ios' ? 32 : 16,
      }}>
        <TouchableOpacity
          onPress={handleContactSeller}
          style={{
            flex: 1, borderWidth: 2, borderColor: colors.primary.default,
            borderRadius: 14, paddingVertical: 14, alignItems: 'center',
            flexDirection: 'row', justifyContent: 'center',
          }}
        >
          <Ionicons name="chatbubble-outline" size={18} color={colors.primary.default} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push(`/review/${listing._id}` as any)}
          style={{
            flex: 1, borderWidth: 2, borderColor: '#F59E0B',
            borderRadius: 14, paddingVertical: 14, alignItems: 'center',
            flexDirection: 'row', justifyContent: 'center',
          }}
        >
          <Ionicons name="star-outline" size={18} color="#F59E0B" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleBuyNow}
          disabled={buying}
          style={{
            flex: 2, backgroundColor: colors.primary.default,
            borderRadius: 14, paddingVertical: 14, alignItems: 'center',
            flexDirection: 'row', justifyContent: 'center',
            shadowColor: colors.primary.default, shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3, shadowRadius: 8, elevation: 5,
            opacity: buying ? 0.7 : 1,
          }}
        >
          {buying ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <>
              <Ionicons name="card-outline" size={18} color="#FFF" />
              <Text style={{ fontFamily: 'Inter-Bold', fontSize: 15, color: '#FFF', marginLeft: 8 }}>{t('detail.buyNow')}</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}
