import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  ActivityIndicator, Modal, FlatList, Alert, Platform, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import Toast from 'react-native-toast-message';
import { useRouter } from 'expo-router';

import api from '../../src/services/api';
import { ENDPOINTS } from '../../src/constants/api';
import { colors } from '../../src/theme/colors';
import { useAuthStore } from '../../src/store/authStore';
import { useLanguageStore } from '../../src/store/languageStore';

export default function SellScreen() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const { t } = useLanguageStore();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<any>(null);
  const [categories, setCategories] = useState<any[]>([]);
  const [condition, setCondition] = useState('good');
  const [city, setCity] = useState('');
  const [imageUris, setImageUris] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);

  const CONDITIONS = [
    { value: 'new', label: t('sell.condition.new') },
    { value: 'like_new', label: t('sell.condition.like_new') },
    { value: 'good', label: t('sell.condition.good') },
    { value: 'fair', label: t('sell.condition.fair') },
  ];

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await api.get(ENDPOINTS.LISTINGS.CATEGORIES);
      setCategories(res.data.data.categories || []);
    } catch (e) {
      console.error('Failed to fetch categories');
    }
  };

  const pickImages = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 0.8,
        selectionLimit: 10 - imageUris.length,
      });

      if (!result.canceled && result.assets) {
        setImageUris(prev => [...prev, ...result.assets.map(a => a.uri)]);
      }
    } catch (e) {
      Toast.show({ type: 'error', text1: 'Could not access photos' });
    }
  };

  const removeImage = (index: number) => {
    setImageUris(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!isAuthenticated) {
      Toast.show({ type: 'error', text1: t('common.loginFirst') });
      router.push('/(auth)/login' as any);
      return;
    }
    if (!title.trim()) { Toast.show({ type: 'error', text1: t('sell.errorTitle') }); return; }
    if (!price.trim() || isNaN(Number(price))) { Toast.show({ type: 'error', text1: t('sell.errorPrice') }); return; }
    if (!selectedCategory) { Toast.show({ type: 'error', text1: t('sell.errorCategory') }); return; }

    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('price', price);
      if (originalPrice) formData.append('originalPrice', originalPrice);
      formData.append('category', selectedCategory._id);
      formData.append('condition', condition);
      if (city) {
        // Send the whole location object as one JSON string — the backend will parse it.
        // Flat keys like location[city] are NOT parsed into a nested object by multer.
        formData.append(
          'location',
          JSON.stringify({
            city: city.trim(),
            country: '',
            coordinates: [0, 0],
          })
        );
      }

      // Attach images
      for (let i = 0; i < imageUris.length; i++) {
        const uri = imageUris[i];
        const filename = uri.split('/').pop() || `photo_${i}.jpg`;
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : 'image/jpeg';
        formData.append('images', { uri, name: filename, type } as any);
      }

      await api.post(ENDPOINTS.LISTINGS.BASE, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      Toast.show({ type: 'success', text1: t('sell.published'), text2: t('sell.publishedSub') });

      // Reset form
      setTitle(''); setDescription(''); setPrice(''); setOriginalPrice('');
      setSelectedCategory(null); setCity(''); setImageUris([]); setCondition('good');

      router.push('/(tabs)/home' as any);
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: t('sell.errorPublish'),
        text2: error.response?.data?.error || '',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={{ paddingTop: 56, paddingBottom: 16, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' }}>
          <Text style={{ fontFamily: 'Inter-Bold', fontSize: 24, color: colors.text.primary }}>{t('sell.title')}</Text>
        </View>

        <View style={{ padding: 20 }}>
          {/* Photo Upload */}
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.text.primary, marginBottom: 10 }}>{t('sell.photos')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
            {/* Add Button */}
            <TouchableOpacity
              onPress={pickImages}
              style={{
                width: 90, height: 90, borderRadius: 14,
                borderWidth: 2, borderStyle: 'dashed', borderColor: colors.border.dark,
                justifyContent: 'center', alignItems: 'center', marginRight: 10,
              }}
            >
              <Ionicons name="camera-outline" size={28} color={colors.text.muted} />
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 11, color: colors.text.muted, marginTop: 4 }}>
                {imageUris.length}/10
              </Text>
            </TouchableOpacity>
            {/* Preview */}
            {imageUris.map((uri, idx) => (
              <View key={idx} style={{ width: 90, height: 90, borderRadius: 14, marginRight: 10, overflow: 'hidden' }}>
                <Image
                  source={{ uri }}
                  style={{ width: 90, height: 90, borderRadius: 14, backgroundColor: '#F3F4F6' }}
                  resizeMode="cover"
                />
                <TouchableOpacity
                  onPress={() => removeImage(idx)}
                  style={{
                    position: 'absolute', top: 4, right: 4,
                    width: 22, height: 22, borderRadius: 11,
                    backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center',
                  }}
                >
                  <Ionicons name="close" size={14} color="#FFF" />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>

          {/* Title */}
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.text.primary, marginBottom: 8 }}>{t('sell.name')} *</Text>
          <TextInput
            style={{
              borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 14,
              paddingHorizontal: 14, paddingVertical: 12,
              fontFamily: 'Inter-Regular', fontSize: 15, color: colors.text.primary,
              backgroundColor: '#F9FAFB', marginBottom: 16,
            }}
            placeholder={t('sell.namePlaceholder')}
            placeholderTextColor={colors.text.muted}
            value={title}
            onChangeText={setTitle}
          />

          {/* Category */}
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.text.primary, marginBottom: 8 }}>{t('sell.category')} *</Text>
          <TouchableOpacity
            onPress={() => setShowCategoryModal(true)}
            style={{
              borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 14,
              paddingHorizontal: 14, paddingVertical: 14,
              backgroundColor: '#F9FAFB', marginBottom: 16,
              flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
            }}
          >
            <Text style={{
              fontFamily: 'Inter-Regular', fontSize: 15,
              color: selectedCategory ? colors.text.primary : colors.text.muted,
            }}>
              {selectedCategory?.name || t('sell.categoryPlaceholder')}
            </Text>
            <Ionicons name="chevron-down" size={20} color={colors.text.muted} />
          </TouchableOpacity>

          {/* Price Row */}
          <View style={{ flexDirection: 'row', marginBottom: 16 }}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.text.primary, marginBottom: 8 }}>{t('sell.price')} *</Text>
              <TextInput
                style={{
                  borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 14,
                  paddingHorizontal: 14, paddingVertical: 12,
                  fontFamily: 'Inter-Regular', fontSize: 15, color: colors.text.primary,
                  backgroundColor: '#F9FAFB',
                }}
                placeholder="0.00"
                placeholderTextColor={colors.text.muted}
                keyboardType="numeric"
                value={price}
                onChangeText={setPrice}
              />
            </View>
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.text.primary, marginBottom: 8 }}>{t('sell.originalPrice')}</Text>
              <TextInput
                style={{
                  borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 14,
                  paddingHorizontal: 14, paddingVertical: 12,
                  fontFamily: 'Inter-Regular', fontSize: 15, color: colors.text.primary,
                  backgroundColor: '#F9FAFB',
                }}
                placeholder="0.00"
                placeholderTextColor={colors.text.muted}
                keyboardType="numeric"
                value={originalPrice}
                onChangeText={setOriginalPrice}
              />
            </View>
          </View>

          {/* Condition */}
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.text.primary, marginBottom: 10 }}>{t('sell.condition')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 16, gap: 8 }}>
            {CONDITIONS.map(c => (
              <TouchableOpacity
                key={c.value}
                onPress={() => setCondition(c.value)}
                style={{
                  paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10,
                  borderWidth: 1.5,
                  borderColor: condition === c.value ? colors.primary.default : '#E5E7EB',
                  backgroundColor: condition === c.value ? '#FEE2E2' : '#F9FAFB',
                }}
              >
                <Text style={{
                  fontFamily: 'Inter-Medium', fontSize: 13,
                  color: condition === c.value ? colors.primary.default : colors.text.secondary,
                }}>{c.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Location */}
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.text.primary, marginBottom: 8 }}>{t('sell.city')}</Text>
          <TextInput
            style={{
              borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 14,
              paddingHorizontal: 14, paddingVertical: 12,
              fontFamily: 'Inter-Regular', fontSize: 15, color: colors.text.primary,
              backgroundColor: '#F9FAFB', marginBottom: 16,
            }}
            placeholder={t('sell.cityPlaceholder')}
            placeholderTextColor={colors.text.muted}
            value={city}
            onChangeText={setCity}
          />

          {/* Description */}
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.text.primary, marginBottom: 8 }}>{t('sell.description')}</Text>
          <TextInput
            style={{
              borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 14,
              paddingHorizontal: 14, paddingVertical: 12, height: 120,
              fontFamily: 'Inter-Regular', fontSize: 15, color: colors.text.primary,
              backgroundColor: '#F9FAFB', marginBottom: 24, textAlignVertical: 'top',
            }}
            placeholder={t('sell.descriptionPlaceholder')}
            placeholderTextColor={colors.text.muted}
            multiline
            value={description}
            onChangeText={setDescription}
          />

          {/* Submit */}
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={isLoading}
            style={{
              backgroundColor: colors.primary.default, borderRadius: 14,
              paddingVertical: 16, alignItems: 'center', marginBottom: 100,
              shadowColor: colors.primary.default, shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3, shadowRadius: 8, elevation: 5,
              opacity: isLoading ? 0.7 : 1,
            }}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={{ fontFamily: 'Inter-Bold', fontSize: 16, color: '#FFFFFF' }}>{t('sell.publish')}</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Category Modal */}
      <Modal visible={showCategoryModal} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: '#FFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '70%' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' }}>
              <Text style={{ fontFamily: 'Inter-Bold', fontSize: 18, color: colors.text.primary }}>{t('sell.selectCategory')}</Text>
              <TouchableOpacity onPress={() => setShowCategoryModal(false)}>
                <Ionicons name="close" size={24} color={colors.text.primary} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={categories}
              keyExtractor={item => item._id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => { setSelectedCategory(item); setShowCategoryModal(false); }}
                  style={{
                    flexDirection: 'row', alignItems: 'center', padding: 16,
                    borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
                    backgroundColor: selectedCategory?._id === item._id ? '#FEE2E2' : '#FFF',
                  }}
                >
                  <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: '#FEE2E2', justifyContent: 'center', alignItems: 'center', marginRight: 12 }}>
                    <Ionicons name="pricetag-outline" size={20} color={colors.primary.default} />
                  </View>
                  <Text style={{ fontFamily: 'Inter-Medium', fontSize: 15, color: colors.text.primary, flex: 1 }}>{item.name}</Text>
                  {selectedCategory?._id === item._id && <Ionicons name="checkmark-circle" size={22} color={colors.primary.default} />}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}
