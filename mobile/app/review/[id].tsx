import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import Toast from 'react-native-toast-message';

import api from '../../src/services/api';
import { colors } from '../../src/theme/colors';
import { useLanguageStore } from '../../src/store/languageStore';

export default function ReviewScreen() {
  const router = useRouter();
  const { id: listingId } = useLocalSearchParams<{ id: string }>();
  const { t } = useLanguageStore();

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!comment.trim()) {
      Toast.show({ type: 'error', text1: t('common.error'), text2: t('review.errorComment') });
      return;
    }

    setLoading(true);
    try {
      await api.post('/reviews', {
        listingId,
        rating,
        comment: comment.trim(),
      });

      Toast.show({ type: 'success', text1: t('review.success') });
      router.back();
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: t('common.error'),
        text2: error.response?.data?.error || t('review.errorSubmit'),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#FFFFFF' }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={{
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingTop: 52, paddingBottom: 14, paddingHorizontal: 16,
        borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
        backgroundColor: '#FFF',
      }}>
        <TouchableOpacity onPress={() => router.back()} style={{ width: 40 }}>
          <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 18, color: colors.text.primary }}>
          {t('review.title')}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 24 }} showsVerticalScrollIndicator={false}>
        <Text style={{ fontFamily: 'Inter-Bold', fontSize: 22, color: colors.text.primary, marginBottom: 8, textAlign: 'center' }}>
          {t('review.subtitle')}
        </Text>
        <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.text.secondary, textAlign: 'center', marginBottom: 32 }}>
          {t('review.description')}
        </Text>

        {/* Star Rating */}
        <View style={{ flexDirection: 'row', justifyContent: 'center', marginBottom: 32, gap: 8 }}>
          {[1, 2, 3, 4, 5].map((star) => (
            <TouchableOpacity key={star} onPress={() => setRating(star)}>
              <Ionicons 
                name={star <= rating ? "star" : "star-outline"} 
                size={40} 
                color={star <= rating ? "#F59E0B" : colors.text.muted} 
              />
            </TouchableOpacity>
          ))}
        </View>

        {/* Comment */}
        <View style={{ marginBottom: 32 }}>
          <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.text.primary, marginBottom: 8 }}>
            {t('review.commentLabel')}
          </Text>
          <TextInput
            style={{
              borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12,
              paddingHorizontal: 16, paddingVertical: 14,
              fontFamily: 'Inter-Regular', fontSize: 15, color: colors.text.primary,
              backgroundColor: '#F9FAFB',
              minHeight: 120,
              textAlignVertical: 'top',
            }}
            placeholder={t('review.commentPlaceholder')}
            placeholderTextColor={colors.text.muted}
            multiline
            value={comment}
            onChangeText={setComment}
          />
        </View>

        <TouchableOpacity
          onPress={handleSubmit}
          disabled={loading}
          style={{
            backgroundColor: colors.primary.default,
            borderRadius: 14, paddingVertical: 16,
            alignItems: 'center',
            shadowColor: colors.primary.default, shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3, shadowRadius: 8, elevation: 5,
            opacity: loading ? 0.7 : 1,
          }}
        >
          {loading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={{ fontFamily: 'Inter-Bold', fontSize: 16, color: '#FFF' }}>{t('review.submit')}</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
