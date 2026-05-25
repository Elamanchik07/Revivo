import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, TextInput, FlatList, TouchableOpacity,
  Image, ActivityIndicator, Dimensions, ScrollView, Modal,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import api from '../src/services/api';
import { ENDPOINTS } from '../src/constants/api';
import { colors } from '../src/theme/colors';
import { useLanguageStore } from '../src/store/languageStore';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = (SCREEN_WIDTH - 48) / 2;

export default function SearchScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { t } = useLanguageStore();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(params.category as string || null);
  const [loading, setLoading] = useState(false);
  const [sortBy, setSortBy] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    searchListings();
  }, [selectedCategory, sortBy]);

  const fetchCategories = async () => {
    try {
      const res = await api.get(ENDPOINTS.LISTINGS.CATEGORIES);
      setCategories(res.data.data.categories || []);
    } catch (e) { }
  };

  const searchListings = async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (query.trim()) params.q = query.trim();
      if (selectedCategory) {
        const cat = categories.find(c => c._id === selectedCategory);
        if (cat) params.category = cat.slug;
      }
      if (sortBy) params.sort = sortBy;
      if (minPrice) params.minPrice = minPrice;
      if (maxPrice) params.maxPrice = maxPrice;

      const queryString = Object.entries(params).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
      const res = await api.get(`${ENDPOINTS.LISTINGS.SEARCH}?${queryString}`);
      setResults(res.data.data.listings || []);
    } catch (e) {
      console.error('Search failed');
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
    <View style={{ flex: 1, backgroundColor: '#FFF' }}>
      {/* Search Header */}
      <View style={{ paddingTop: 52, paddingHorizontal: 16, paddingBottom: 12, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#F3F4F6' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 12 }}>
            <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
          </TouchableOpacity>
          <View style={{
            flex: 1, flexDirection: 'row', alignItems: 'center',
            backgroundColor: '#F3F4F6', borderRadius: 12, paddingHorizontal: 12,
          }}>
            <Ionicons name="search" size={18} color={colors.text.muted} />
            <TextInput
              style={{
                flex: 1, fontFamily: 'Inter-Regular', fontSize: 15,
                color: colors.text.primary, paddingVertical: 10, marginLeft: 8,
              }}
              placeholder={t('search.placeholder')}
              placeholderTextColor={colors.text.muted}
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={searchListings}
              returnKeyType="search"
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => { setQuery(''); searchListings(); }}>
                <Ionicons name="close-circle" size={18} color={colors.text.muted} />
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity onPress={() => setShowFilters(true)} style={{ marginLeft: 12 }}>
            <Ionicons name="options-outline" size={24} color={colors.text.primary} />
          </TouchableOpacity>
        </View>

        {/* Category chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }}>
          <TouchableOpacity
            onPress={() => setSelectedCategory(null)}
            style={{
              paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, marginRight: 8,
              backgroundColor: !selectedCategory ? colors.primary.default : '#F3F4F6',
            }}
          >
            <Text style={{
              fontFamily: 'Inter-Medium', fontSize: 13,
              color: !selectedCategory ? '#FFF' : colors.text.secondary,
            }}>{t('search.all')}</Text>
          </TouchableOpacity>
          {categories.map(cat => (
            <TouchableOpacity
              key={cat._id}
              onPress={() => setSelectedCategory(selectedCategory === cat._id ? null : cat._id)}
              style={{
                paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, marginRight: 8,
                backgroundColor: selectedCategory === cat._id ? colors.primary.default : '#F3F4F6',
              }}
            >
              <Text style={{
                fontFamily: 'Inter-Medium', fontSize: 13,
                color: selectedCategory === cat._id ? '#FFF' : colors.text.secondary,
              }}>{cat.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Results */}
      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={colors.primary.default} />
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={item => item._id}
          renderItem={renderItem}
          numColumns={2}
          columnWrapperStyle={{ justifyContent: 'space-between', paddingHorizontal: 16 }}
          contentContainerStyle={{ paddingTop: 16, paddingBottom: 100 }}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', paddingTop: 80 }}>
              <Ionicons name="search-outline" size={60} color={colors.border.dark} />
              <Text style={{ fontFamily: 'Inter-Medium', fontSize: 16, color: colors.text.muted, marginTop: 12 }}>{t('search.noResults')}</Text>
            </View>
          }
        />
      )}

      {/* Filters Modal */}
      <Modal visible={showFilters} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: '#FFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <Text style={{ fontFamily: 'Inter-Bold', fontSize: 18, color: colors.text.primary }}>{t('search.filters')}</Text>
              <TouchableOpacity onPress={() => setShowFilters(false)}>
                <Ionicons name="close" size={24} color={colors.text.primary} />
              </TouchableOpacity>
            </View>

            {/* Sort */}
            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.text.primary, marginBottom: 10 }}>{t('search.sortBy')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
              {[
                { value: '', label: t('search.sort.latest') },
                { value: 'price_asc', label: t('search.sort.priceAsc') },
                { value: 'price_desc', label: t('search.sort.priceDesc') },
                { value: 'popular', label: t('search.sort.popular') },
              ].map(s => (
                <TouchableOpacity
                  key={s.value}
                  onPress={() => setSortBy(s.value)}
                  style={{
                    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10,
                    borderWidth: 1.5,
                    borderColor: sortBy === s.value ? colors.primary.default : '#E5E7EB',
                    backgroundColor: sortBy === s.value ? '#FEE2E2' : '#FFF',
                  }}
                >
                  <Text style={{
                    fontFamily: 'Inter-Medium', fontSize: 13,
                    color: sortBy === s.value ? colors.primary.default : colors.text.secondary,
                  }}>{s.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Price Range */}
            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.text.primary, marginBottom: 10 }}>{t('search.priceRange')}</Text>
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 24 }}>
              <TextInput
                style={{
                  flex: 1, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12,
                  paddingHorizontal: 14, paddingVertical: 10,
                  fontFamily: 'Inter-Regular', fontSize: 14, color: colors.text.primary,
                }}
                placeholder={t('search.minPrice')} placeholderTextColor={colors.text.muted}
                keyboardType="numeric" value={minPrice} onChangeText={setMinPrice}
              />
              <TextInput
                style={{
                  flex: 1, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12,
                  paddingHorizontal: 14, paddingVertical: 10,
                  fontFamily: 'Inter-Regular', fontSize: 14, color: colors.text.primary,
                }}
                placeholder={t('search.maxPrice')} placeholderTextColor={colors.text.muted}
                keyboardType="numeric" value={maxPrice} onChangeText={setMaxPrice}
              />
            </View>

            {/* Apply */}
            <TouchableOpacity
              onPress={() => { setShowFilters(false); searchListings(); }}
              style={{
                backgroundColor: colors.primary.default, borderRadius: 14,
                paddingVertical: 16, alignItems: 'center',
              }}
            >
              <Text style={{ fontFamily: 'Inter-Bold', fontSize: 16, color: '#FFF' }}>{t('search.apply')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
