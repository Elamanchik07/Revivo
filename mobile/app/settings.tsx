import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Modal, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../src/theme/colors';
import { useLanguageStore } from '../src/store/languageStore';
import { useAuthStore } from '../src/store/authStore';
import type { Language } from '../src/i18n/translations';

export default function SettingsScreen() {
  const router = useRouter();
  const { t, language, setLanguage } = useLanguageStore();
  const { logout, isAuthenticated } = useAuthStore();
  const [showLangModal, setShowLangModal] = useState(false);

  const LANGUAGES: { code: Language; flag: string; name: string }[] = [
    { code: 'ru', flag: '🇷🇺', name: 'Русский' },
    { code: 'en', flag: '🇺🇸', name: 'English' },
  ];

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      {/* Header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 52, paddingBottom: 14, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#F3F4F6', backgroundColor: '#FFF' }}>
        <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 12 }}>
          <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={{ fontFamily: 'Inter-Bold', fontSize: 20, color: colors.text.primary }}>
          {t('profile.menu.settings')}
        </Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16 }}>
        {/* Language Section */}
        <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.text.muted, marginBottom: 8, marginTop: 10, textTransform: 'uppercase' }}>
          {t('profile.menu.language')}
        </Text>
        <View style={{ backgroundColor: '#F9FAFB', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: '#E5E7EB' }}>
          <TouchableOpacity onPress={() => setShowLangModal(true)} style={{ flexDirection: 'row', alignItems: 'center', padding: 16 }}>
            <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: '#E0E7FF', justifyContent: 'center', alignItems: 'center', marginRight: 12 }}>
              <Ionicons name="language" size={20} color="#4F46E5" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 16, color: colors.text.primary }}>
                {t('profile.menu.language')}
              </Text>
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.text.muted, marginTop: 2 }}>
                {language === 'ru' ? '🇷🇺 Русский' : '🇺🇸 English'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.text.muted} />
          </TouchableOpacity>
        </View>

        {/* Account Section (if logged in) */}
        {isAuthenticated && (
          <>
            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.text.muted, marginBottom: 8, marginTop: 24, textTransform: 'uppercase' }}>
              Аккаунт
            </Text>
            <View style={{ backgroundColor: '#F9FAFB', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: '#E5E7EB' }}>
              <TouchableOpacity onPress={handleLogout} style={{ flexDirection: 'row', alignItems: 'center', padding: 16 }}>
                <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: '#FEE2E2', justifyContent: 'center', alignItems: 'center', marginRight: 12 }}>
                  <Ionicons name="log-out" size={20} color={colors.status.error} />
                </View>
                <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 16, color: colors.status.error, flex: 1 }}>
                  {t('profile.logout')}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>

      {/* Language Modal */}
      <Modal visible={showLangModal} animationType="fade" transparent>
        <TouchableOpacity activeOpacity={1} onPress={() => setShowLangModal(false)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ backgroundColor: '#FFF', borderRadius: 20, width: 300, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 }}>
            <View style={{ padding: 20, borderBottomWidth: 1, borderBottomColor: '#F3F4F6', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontFamily: 'Inter-Bold', fontSize: 18, color: colors.text.primary }}>
                {t('profile.menu.language')}
              </Text>
              <TouchableOpacity onPress={() => setShowLangModal(false)}>
                <Ionicons name="close" size={24} color={colors.text.muted} />
              </TouchableOpacity>
            </View>
            {LANGUAGES.map(lang => (
              <TouchableOpacity 
                key={lang.code} 
                onPress={() => { setLanguage(lang.code); setShowLangModal(false); }} 
                style={{
                  flexDirection: 'row', alignItems: 'center', padding: 18, borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
                  backgroundColor: language === lang.code ? '#FEE2E2' : '#FFF',
                }}
              >
                <Text style={{ fontSize: 26, marginRight: 14 }}>{lang.flag}</Text>
                <Text style={{ fontFamily: 'Inter-Medium', fontSize: 16, color: colors.text.primary, flex: 1 }}>{lang.name}</Text>
                {language === lang.code && <Ionicons name="checkmark-circle" size={24} color={colors.primary.default} />}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}
