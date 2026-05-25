import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Keyboard, TextInput, ActivityIndicator, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter, Link } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

import { useAuthStore } from '../../src/store/authStore';
import api from '../../src/services/api';
import { ENDPOINTS } from '../../src/constants/api';
import { colors } from '../../src/theme/colors';
import { useLanguageStore } from '../../src/store/languageStore';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuthStore();
  const { t } = useLanguageStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Toast.show({ type: 'error', text1: t('auth.fillAll') });
      return;
    }

    Keyboard.dismiss();
    setIsLoading(true);

    try {
      const response = await api.post(ENDPOINTS.AUTH.LOGIN, { email, password });
      const { user, tokens } = response.data.data;

      await login(user, tokens.accessToken, tokens.refreshToken);
      router.replace('/(tabs)/home');
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: t('auth.loginFailed'),
        text2: error.response?.data?.error || ''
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
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Logo */}
        <View style={{ alignItems: 'center', marginBottom: 40 }}>
          <View style={{
            width: 64,
            height: 64,
            backgroundColor: colors.primary.default,
            borderRadius: 18,
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: 16,
            shadowColor: colors.primary.default,
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.35,
            shadowRadius: 12,
            elevation: 8,
          }}>
            <Text style={{ fontFamily: 'Inter-Bold', fontSize: 30, color: '#FFFFFF' }}>R</Text>
          </View>
          <Text style={{ fontFamily: 'Inter-Bold', fontSize: 28, color: colors.text.primary, marginBottom: 6 }}>
            {t('auth.welcomeBack')}
          </Text>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.text.secondary, textAlign: 'center' }}>
            {t('auth.loginSubtitle')}
          </Text>
        </View>

        {/* Email Input */}
        <View style={{ marginBottom: 16 }}>
          <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.text.primary, marginBottom: 8 }}>{t('auth.email')}</Text>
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

        {/* Password Input */}
        <View style={{ marginBottom: 8 }}>
          <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.text.primary, marginBottom: 8 }}>{t('auth.password')}</Text>
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            borderWidth: 1,
            borderColor: '#E5E7EB',
            borderRadius: 14,
            paddingHorizontal: 14,
            backgroundColor: '#F9FAFB',
          }}>
            <Ionicons name="lock-closed-outline" size={20} color={colors.text.muted} />
            <TextInput
              style={{
                flex: 1,
                fontFamily: 'Inter-Regular',
                fontSize: 15,
                color: colors.text.primary,
                paddingVertical: 14,
                marginLeft: 10,
              }}
              placeholder={t('auth.passwordPlaceholder')}
              placeholderTextColor={colors.text.muted}
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.text.muted} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Forgot Password */}
        <TouchableOpacity 
          onPress={() => router.push('/(auth)/forgot-password' as any)}
          style={{ alignSelf: 'flex-end', marginBottom: 24, marginTop: 4 }}
        >
          <Text style={{ fontFamily: 'Inter-Medium', fontSize: 13, color: colors.primary.default }}>{t('auth.forgotPassword')}</Text>
        </TouchableOpacity>

        {/* Login Button */}
        <TouchableOpacity
          onPress={handleLogin}
          disabled={isLoading}
          style={{
            backgroundColor: colors.primary.default,
            borderRadius: 14,
            paddingVertical: 16,
            alignItems: 'center',
            marginBottom: 24,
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
            <Text style={{ fontFamily: 'Inter-Bold', fontSize: 16, color: '#FFFFFF' }}>{t('auth.login')}</Text>
          )}
        </TouchableOpacity>

        {/* Divider */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 24 }}>
          <View style={{ flex: 1, height: 1, backgroundColor: '#E5E7EB' }} />
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.text.muted, marginHorizontal: 16 }}>{t('auth.orContinue')}</Text>
          <View style={{ flex: 1, height: 1, backgroundColor: '#E5E7EB' }} />
        </View>

        {/* Social Buttons */}
        <View style={{ flexDirection: 'row', justifyContent: 'center', marginBottom: 32 }}>
          <TouchableOpacity 
            onPress={() => Toast.show({ type: 'info', text1: 'Social login is under development' })}
            style={{
            width: 56,
            height: 56,
            borderRadius: 28,
            borderWidth: 1,
            borderColor: '#E5E7EB',
            justifyContent: 'center',
            alignItems: 'center',
            marginRight: 16,
          }}>
            <Ionicons name="logo-google" size={24} color={colors.text.primary} />
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={() => Toast.show({ type: 'info', text1: 'Social login is under development' })}
            style={{
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: '#000000',
            justifyContent: 'center',
            alignItems: 'center',
          }}>
            <Ionicons name="logo-apple" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Sign Up */}
        <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.text.secondary }}>
            {t('auth.noAccount')}
          </Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
            <Text style={{ fontFamily: 'Inter-Bold', fontSize: 14, color: colors.primary.default }}>{t('auth.signUp')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
