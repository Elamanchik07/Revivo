import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, Image, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import Toast from 'react-native-toast-message';

import api from '../src/services/api';
import { ENDPOINTS } from '../src/constants/api';
import { colors } from '../src/theme/colors';
import { useLanguageStore } from '../src/store/languageStore';
import { useAuthStore } from '../src/store/authStore';

export default function EditProfileScreen() {
  const router = useRouter();
  const { t } = useLanguageStore();
  const { user, login } = useAuthStore();

  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [avatarUri, setAvatarUri] = useState<string | null>(user?.avatar || null);
  const [loading, setLoading] = useState(false);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setAvatarUri(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    if (!firstName.trim()) {
      Toast.show({ type: 'error', text1: t('common.error'), text2: t('editProfile.errorName') });
      return;
    }

    setLoading(true);
    try {
      // 1. Update Profile text data
      const profileRes = await api.put(`${ENDPOINTS.USERS.PROFILE}/profile`, {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
      });
      let updatedUser = profileRes.data.data.user;

      // 2. Upload Avatar if changed
      if (avatarUri && avatarUri !== user?.avatar) {
        const formData = new FormData();
        const filename = avatarUri.split('/').pop() || 'avatar.jpg';
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : `image`;

        formData.append('image', { uri: avatarUri, name: filename, type } as any);

        const avatarRes = await api.put(ENDPOINTS.USERS.AVATAR, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        updatedUser = avatarRes.data.data.user;
      }

      // Update auth store with new user object
      const accessToken = await api.defaults.headers.common['Authorization']?.toString().split(' ')[1];
      if (accessToken) {
         // Note: Assuming we have refresh token in storage or don't need it for just updating user obj
         useAuthStore.setState({ user: updatedUser });
      }

      Toast.show({ type: 'success', text1: t('editProfile.success') });
      router.back();
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: t('common.error'),
        text2: error.response?.data?.error || t('editProfile.errorSave'),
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
          {t('editProfile.title')}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 24 }} showsVerticalScrollIndicator={false}>
        {/* Avatar Picker */}
        <View style={{ alignItems: 'center', marginBottom: 32 }}>
          <TouchableOpacity onPress={pickImage} style={{ position: 'relative' }}>
            <View style={{
              width: 100, height: 100, borderRadius: 50,
              backgroundColor: '#F3F4F6',
              justifyContent: 'center', alignItems: 'center',
              overflow: 'hidden',
            }}>
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={{ width: '100%', height: '100%' }} />
              ) : (
                <Text style={{ fontFamily: 'Inter-Bold', fontSize: 36, color: colors.primary.default }}>
                  {firstName?.[0] || 'U'}
                </Text>
              )}
            </View>
            <View style={{
              position: 'absolute', bottom: 0, right: 0,
              width: 32, height: 32, borderRadius: 16,
              backgroundColor: colors.primary.default,
              justifyContent: 'center', alignItems: 'center',
              borderWidth: 2, borderColor: '#FFF',
            }}>
              <Ionicons name="camera" size={16} color="#FFF" />
            </View>
          </TouchableOpacity>
          <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.text.muted, marginTop: 12 }}>
            {t('editProfile.changePhoto')}
          </Text>
        </View>

        {/* Form */}
        <View style={{ marginBottom: 20 }}>
          <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.text.primary, marginBottom: 8 }}>
            {t('auth.firstName')}
          </Text>
          <TextInput
            style={{
              borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12,
              paddingHorizontal: 16, paddingVertical: 14,
              fontFamily: 'Inter-Regular', fontSize: 15, color: colors.text.primary,
              backgroundColor: '#F9FAFB',
            }}
            value={firstName}
            onChangeText={setFirstName}
          />
        </View>

        <View style={{ marginBottom: 32 }}>
          <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.text.primary, marginBottom: 8 }}>
            {t('auth.lastName')}
          </Text>
          <TextInput
            style={{
              borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12,
              paddingHorizontal: 16, paddingVertical: 14,
              fontFamily: 'Inter-Regular', fontSize: 15, color: colors.text.primary,
              backgroundColor: '#F9FAFB',
            }}
            value={lastName}
            onChangeText={setLastName}
          />
        </View>

        <TouchableOpacity
          onPress={handleSave}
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
            <Text style={{ fontFamily: 'Inter-Bold', fontSize: 16, color: '#FFF' }}>{t('editProfile.save')}</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
