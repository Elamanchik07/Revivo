import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Keyboard, TextInput, ActivityIndicator, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

import api from '../../src/services/api';
import { ENDPOINTS } from '../../src/constants/api';
import { colors } from '../../src/theme/colors';
import { useLanguageStore } from '../../src/store/languageStore';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { t } = useLanguageStore();

  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const handleSend = async () => {
    if (!email) {
      Toast.show({ type: 'error', text1: t('auth.fillAll') });
      return;
    }

    Keyboard.dismiss();
    setIsLoading(true);

    try {
      await api.post('/auth/forgot-password', { email });
      setIsSent(true);
      Toast.show({
        type: 'success',
        text1: t('forgot.success'),
        text2: t('forgot.successSub'),
      });
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: t('common.error'),
        text2: error.response?.data?.error || '',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#FFFFFF' }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, padding: 24, paddingTop: 60 }}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity onPress={() => router.back()} style={{ marginBottom: 30, alignSelf: 'flex-start' }}>
          <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
        </TouchableOpacity>

        {/* Header */}
        <View style={{ marginBottom: 32 }}>
          <Text style={{ fontFamily: 'Inter-Bold', fontSize: 28, color: colors.text.primary, marginBottom: 8 }}>
            {t('forgot.title')}
          </Text>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.text.secondary }}>
            {t('forgot.subtitle')}
          </Text>
        </View>

        {!isSent ? (
          <>
            {/* Email Input */}
            <View style={{ marginBottom: 24 }}>
              <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.text.primary, marginBottom: 8 }}>
                {t('auth.email')}
              </Text>
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                borderWidth: 1,
                borderColor: '#E5E7EB',
                borderRadius: 14,
                paddingHorizontal: 14,
                backgroundColor: '#F9FAFB',
              }}>
                <Ionicons name="mail-outline" size={20} color={colors.text.muted} />
                <TextInput
                  style={{
                    flex: 1,
                    fontFamily: 'Inter-Regular',
                    fontSize: 15,
                    color: colors.text.primary,
                    paddingVertical: 14,
                    marginLeft: 10,
                  }}
                  placeholder={t('auth.emailPlaceholder')}
                  placeholderTextColor={colors.text.muted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                />
              </View>
            </View>

            {/* Send Button */}
            <TouchableOpacity
              onPress={handleSend}
              disabled={isLoading}
              style={{
                backgroundColor: colors.primary.default,
                borderRadius: 14,
                paddingVertical: 16,
                alignItems: 'center',
                shadowColor: colors.primary.default,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.3,
                shadowRadius: 8,
                elevation: 5,
                opacity: isLoading ? 0.7 : 1,
              }}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={{ fontFamily: 'Inter-Bold', fontSize: 16, color: '#FFFFFF' }}>{t('forgot.send')}</Text>
              )}
            </TouchableOpacity>
          </>
        ) : (
          <View style={{ alignItems: 'center', marginTop: 40 }}>
            <View style={{
              width: 80, height: 80, borderRadius: 40,
              backgroundColor: '#D1FAE5',
              justifyContent: 'center', alignItems: 'center',
              marginBottom: 20
            }}>
              <Ionicons name="checkmark-circle" size={48} color="#10B981" />
            </View>
            <Text style={{ fontFamily: 'Inter-Bold', fontSize: 22, color: colors.text.primary, marginBottom: 8 }}>
              {t('forgot.success')}
            </Text>
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.text.secondary, textAlign: 'center', marginBottom: 30 }}>
              {t('forgot.successSub')}
            </Text>
            
            <TouchableOpacity
              onPress={() => router.replace('/(auth)/login' as any)}
              style={{
                width: '100%',
                backgroundColor: '#F3F4F6',
                borderRadius: 14,
                paddingVertical: 16,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontFamily: 'Inter-Bold', fontSize: 16, color: colors.text.primary }}>{t('forgot.back')}</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
