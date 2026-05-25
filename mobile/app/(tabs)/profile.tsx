import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../src/store/authStore';
import { useLanguageStore } from '../../src/store/languageStore';
import { colors } from '../../src/theme/colors';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuthStore();
  const { t, language } = useLanguageStore();

  const handleLogout = async () => {
    await logout();
  };

  const MENU_ITEMS = [
    { icon: 'wallet-outline', label: t('profile.menu.wallet'), subtitle: t('profile.menu.walletSub'), route: '/wallet' },
    { icon: 'heart-outline', label: t('profile.menu.saved'), subtitle: t('profile.menu.savedSub'), route: '/saved' },
    { icon: 'time-outline', label: t('profile.menu.history'), subtitle: t('profile.menu.historySub'), route: '/history' },
    { icon: 'settings-outline', label: t('profile.menu.settings'), subtitle: t('profile.menu.settingsSub'), route: '/settings' },
    { icon: 'help-circle-outline', label: t('profile.menu.help'), subtitle: t('profile.menu.helpSub'), route: '/help' },
  ];

  if (!isAuthenticated) {
    return (
      <View style={{ flex: 1, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center', padding: 40 }}>
        <View style={{ width: 64, height: 64, backgroundColor: colors.primary.default, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginBottom: 16 }}>
          <Text style={{ fontFamily: 'Inter-Bold', fontSize: 30, color: '#FFF' }}>R</Text>
        </View>
        <Text style={{ fontFamily: 'Inter-Bold', fontSize: 22, color: colors.text.primary, marginBottom: 8 }}>{t('profile.welcome')}</Text>
        <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.text.secondary, textAlign: 'center', marginBottom: 24 }}>{t('profile.loginPrompt')}</Text>
        <TouchableOpacity onPress={() => router.push('/(auth)/login' as any)} style={{ backgroundColor: colors.primary.default, borderRadius: 14, paddingVertical: 14, paddingHorizontal: 40, marginBottom: 16 }}>
          <Text style={{ fontFamily: 'Inter-Bold', fontSize: 16, color: '#FFF' }}>{t('common.login')}</Text>
        </TouchableOpacity>
        
        <TouchableOpacity onPress={() => router.push('/settings')} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
          <Ionicons name="settings-outline" size={18} color={colors.primary.default} style={{ marginRight: 6 }} />
          <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.primary.default }}>{t('profile.menu.settings')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={{ backgroundColor: colors.primary.default, paddingTop: 60, paddingBottom: 30, paddingHorizontal: 20, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }}>
          <Text style={{ fontFamily: 'Inter-Bold', fontSize: 24, color: '#FFFFFF', marginBottom: 20 }}>{t('profile.title')}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', marginRight: 16 }}>
              {user?.avatar ? <Image source={{ uri: user.avatar }} style={{ width: 64, height: 64, borderRadius: 32 }} /> :
                <Text style={{ fontFamily: 'Inter-Bold', fontSize: 24, color: '#FFFFFF' }}>{user?.firstName?.[0] || 'U'}</Text>}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: 'Inter-Bold', fontSize: 20, color: '#FFFFFF' }}>{user?.firstName || t('profile.guest')} {user?.lastName || ''}</Text>
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 2 }}>{user?.email || ''}</Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/edit-profile')} style={{ padding: 8, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 12 }}>
              <Ionicons name="pencil" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Stats */}
        <View style={{ flexDirection: 'row', marginHorizontal: 16, marginTop: -20, backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 4 }}>
          {[
            { label: t('profile.stats.listings'), value: user?.stats?.listings || 0 },
            { label: t('profile.stats.sales'), value: user?.stats?.sales || 0 },
            { label: t('profile.stats.rating'), value: user?.stats?.rating?.toFixed(1) || '0.0' },
          ].map((stat, idx) => (
            <View key={idx} style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ fontFamily: 'Inter-Bold', fontSize: 22, color: colors.text.primary }}>{stat.value}</Text>
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.text.muted, marginTop: 4 }}>{stat.label}</Text>
            </View>
          ))}
        </View>

        {/* Menu */}
        <View style={{ marginTop: 24, paddingHorizontal: 16, paddingBottom: 100 }}>
          {MENU_ITEMS.map((item, idx) => (
            <TouchableOpacity 
              key={idx} 
              onPress={() => item.route && router.push(item.route as any)}
              style={{
                flexDirection: 'row', alignItems: 'center', paddingVertical: 16,
                borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
              }}
            >
              <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: '#FEE2E2', justifyContent: 'center', alignItems: 'center', marginRight: 14 }}>
                <Ionicons name={item.icon as any} size={22} color={colors.primary.default} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.text.primary }}>{item.label}</Text>
                <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.text.muted, marginTop: 2 }}>{item.subtitle}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.text.muted} />
            </TouchableOpacity>
          ))}

          {/* Log Out Item */}
          <TouchableOpacity 
            onPress={handleLogout}
            style={{
              flexDirection: 'row', alignItems: 'center', paddingVertical: 16,
            }}
          >
            <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: colors.status.errorLight, justifyContent: 'center', alignItems: 'center', marginRight: 14 }}>
              <Ionicons name="log-out-outline" size={22} color={colors.status.error} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.status.error }}>{t('profile.logout')}</Text>
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.text.muted, marginTop: 2 }}>{t('profile.logoutSub')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.text.muted} />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}
