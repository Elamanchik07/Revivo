import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Keyboard, TextInput, ActivityIndicator, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

import { useAuthStore } from '../../src/store/authStore';
import api from '../../src/services/api';
import { ENDPOINTS } from '../../src/constants/api';
import { colors } from '../../src/theme/colors';
import { useLanguageStore } from '../../src/store/languageStore';

const InputField = ({ icon, placeholder, value, onChangeText, secureTextEntry, rightIcon, onRightIconPress, ...props }: any) => (
  <View style={{
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 14,
    paddingHorizontal: 14, backgroundColor: '#F9FAFB', marginBottom: 14,
  }}>
    <Ionicons name={icon} size={20} color={colors.text.muted} />
    <TextInput
      style={{
        flex: 1, fontFamily: 'Inter-Regular', fontSize: 15,
        color: colors.text.primary, paddingVertical: 14, marginLeft: 10,
      }}
      placeholder={placeholder}
      placeholderTextColor={colors.text.muted}
      value={value}
      onChangeText={onChangeText}
      secureTextEntry={secureTextEntry}
      {...props}
    />
    {rightIcon && (
      <TouchableOpacity onPress={onRightIconPress}>
        <Ionicons name={rightIcon} size={20} color={colors.text.muted} />
      </TouchableOpacity>
    )}
  </View>
);

export default function RegisterScreen() {
  const router = useRouter();
  const { login } = useAuthStore();
  const { t } = useLanguageStore();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleRegister = async () => {
    if (!firstName || !lastName || !email || !password) {
      Toast.show({ type: 'error', text1: t('auth.fillAll') });
      return;
    }
    if (password.length < 8) {
      Toast.show({ type: 'error', text1: t('auth.passwordMin') });
      return;
    }

    Keyboard.dismiss();
    setIsLoading(true);

    try {
      const cleanedFirstName = firstName.toLowerCase().trim().replace(/\s+/g, '_');
      const response = await api.post(ENDPOINTS.AUTH.REGISTER, {
        firstName, lastName, email, password,
        username: `${cleanedFirstName}_${Date.now().toString(36)}`,
      });
      const { user, tokens } = response.data.data;

      await login(user, tokens.accessToken, tokens.refreshToken);
      router.replace('/(tabs)/home');
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: t('auth.registerFailed'),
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
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Logo */}
        <View style={{ alignItems: 'center', marginBottom: 32 }}>
          <View style={{
            width: 64, height: 64, backgroundColor: colors.primary.default,
            borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginBottom: 16,
            shadowColor: colors.primary.default, shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.35, shadowRadius: 12, elevation: 8,
          }}>
            <Text style={{ fontFamily: 'Inter-Bold', fontSize: 30, color: '#FFFFFF' }}>R</Text>
          </View>
          <Text style={{ fontFamily: 'Inter-Bold', fontSize: 28, color: colors.text.primary, marginBottom: 6 }}>{t('auth.createAccount')}</Text>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.text.secondary, textAlign: 'center' }}>
            {t('auth.createSubtitle')}
          </Text>
        </View>

        {/* Name Row */}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <InputField icon="person-outline" placeholder={t('auth.firstName')} value={firstName} onChangeText={setFirstName} />
          </View>
          <View style={{ flex: 1 }}>
            <InputField icon="person-outline" placeholder={t('auth.lastName')} value={lastName} onChangeText={setLastName} />
          </View>
        </View>

        <InputField icon="mail-outline" placeholder={t('auth.emailPlaceholder')} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />

        <InputField
          icon="lock-closed-outline"
          placeholder={t('auth.passwordPlaceholder')}
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!showPassword}
          rightIcon={showPassword ? 'eye-off-outline' : 'eye-outline'}
          onRightIconPress={() => setShowPassword(!showPassword)}
        />

        {/* Register Button */}
        <TouchableOpacity
          onPress={handleRegister}
          disabled={isLoading}
          style={{
            backgroundColor: colors.primary.default, borderRadius: 14, paddingVertical: 16,
            alignItems: 'center', marginBottom: 24,
            shadowColor: colors.primary.default, shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3, shadowRadius: 8, elevation: 5,
            opacity: isLoading ? 0.7 : 1,
          }}
        >
          {isLoading ? <ActivityIndicator color="#FFFFFF" /> : (
            <Text style={{ fontFamily: 'Inter-Bold', fontSize: 16, color: '#FFFFFF' }}>{t('auth.createAccount')}</Text>
          )}
        </TouchableOpacity>

        {/* Footer */}
        <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.text.secondary }}>
            {t('auth.hasAccount')}
          </Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
            <Text style={{ fontFamily: 'Inter-Bold', fontSize: 14, color: colors.primary.default }}>{t('auth.loginLink')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
