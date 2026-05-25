import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import api from '../../src/services/api';
import { ENDPOINTS } from '../../src/constants/api';
import { colors } from '../../src/theme/colors';
import { useAuthStore } from '../../src/store/authStore';
import { useLanguageStore } from '../../src/store/languageStore';

export default function MessagesScreen() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  const { t } = useLanguageStore();
  const [conversations, setConversations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchConversations = async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    setError(null);
    try {
      const response = await api.get(ENDPOINTS.MESSAGES.CONVERSATIONS);
      setConversations(response.data.data.conversations || []);
    } catch (err: any) {
      console.error('Failed to fetch conversations:', err?.response?.data || err.message);
      setError(err?.response?.data?.error || 'Failed to load conversations');
      setConversations([]);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      setLoading(true);
      fetchConversations();
    }, [isAuthenticated])
  );

  const formatMessageTime = (dateStr: string) => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '';
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      {/* Header */}
      <View style={{
        paddingTop: 56,
        paddingBottom: 16,
        paddingHorizontal: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <Text style={{ fontFamily: 'Inter-Bold', fontSize: 24, color: colors.text.primary }}>{t('messages.title')}</Text>
        <TouchableOpacity>
          <Ionicons name="search" size={24} color={colors.text.primary} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={colors.primary.default} />
        </View>
      ) : !isAuthenticated ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 }}>
          <Ionicons name="lock-closed-outline" size={64} color="#E5E7EB" />
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 18, color: colors.text.primary, marginTop: 16, marginBottom: 8, textAlign: 'center' }}>
            {t('common.loginFirst')}
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/(auth)/login' as any)}
            style={{ backgroundColor: colors.primary.default, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 32, marginTop: 8 }}
          >
            <Text style={{ fontFamily: 'Inter-Bold', fontSize: 15, color: '#FFF' }}>{t('common.login')}</Text>
          </TouchableOpacity>
        </View>
      ) : error ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 }}>
          <Ionicons name="wifi-outline" size={64} color="#E5E7EB" />
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 16, color: colors.text.primary, marginTop: 16, textAlign: 'center' }}>
            {error}
          </Text>
          <TouchableOpacity onPress={() => { setLoading(true); fetchConversations(); }} style={{ marginTop: 16 }}>
            <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.primary.default }}>Повторить</Text>
          </TouchableOpacity>
        </View>
      ) : conversations.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 }}>
          <Ionicons name="chatbubbles-outline" size={80} color="#E5E7EB" />
          <Text style={{
            fontFamily: 'Inter-SemiBold',
            fontSize: 18,
            color: colors.text.primary,
            marginTop: 16,
            marginBottom: 8,
            textAlign: 'center',
          }}>{t('messages.empty')}</Text>
          <Text style={{
            fontFamily: 'Inter-Regular',
            fontSize: 14,
            color: colors.text.secondary,
            textAlign: 'center',
            lineHeight: 20,
          }}>{t('messages.emptySub')}</Text>
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => {
            const otherParticipant = item.participants?.find((p: any) => p._id !== user?._id);
            const isUnread = item.unreadCount > 0;
            
            // Check if user has been online in the last 5 minutes
            const isOnline = otherParticipant?.lastSeen && 
              (new Date().getTime() - new Date(otherParticipant.lastSeen).getTime()) < 5 * 60 * 1000;

            return (
              <TouchableOpacity
                onPress={() => router.push(`/chat/${item._id}` as any)}
                style={{
                  flexDirection: 'row',
                  padding: 16,
                  borderBottomWidth: 1,
                  borderBottomColor: '#F3F4F6',
                  backgroundColor: isUnread ? '#FFF5F5' : '#FFFFFF',
                }}
              >
                {/* Avatar with Online Status Indicator */}
                <View style={{ marginRight: 12, position: 'relative' }}>
                  {otherParticipant?.avatar ? (
                    <Image
                      source={{ uri: otherParticipant.avatar }}
                      style={{ width: 48, height: 48, borderRadius: 24 }}
                    />
                  ) : (
                    <View style={{
                      width: 48,
                      height: 48,
                      borderRadius: 24,
                      backgroundColor: '#FEE2E2',
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}>
                      <Text style={{ fontFamily: 'Inter-Bold', fontSize: 18, color: colors.primary.default }}>
                        {otherParticipant?.firstName?.[0] || '?'}
                      </Text>
                    </View>
                  )}
                  {isOnline && (
                    <View style={{
                      position: 'absolute',
                      bottom: 0,
                      right: 0,
                      width: 14,
                      height: 14,
                      borderRadius: 7,
                      backgroundColor: '#10B981',
                      borderWidth: 2,
                      borderColor: '#FFFFFF',
                    }} />
                  )}
                </View>

                {/* Name, Last Message and Unread badge */}
                <View style={{ flex: 1, justifyContent: 'center' }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ 
                      fontFamily: isUnread ? 'Inter-SemiBold' : 'Inter-Medium', 
                      fontSize: 15, 
                      color: colors.text.primary 
                    }} numberOfLines={1}>
                      {otherParticipant?.firstName || 'User'} {otherParticipant?.lastName || ''}
                    </Text>
                    {item.lastMessageAt && (
                      <Text style={{ 
                        fontFamily: 'Inter-Regular', 
                        fontSize: 11, 
                        color: isUnread ? colors.primary.default : colors.text.muted 
                      }}>
                        {formatMessageTime(item.lastMessageAt)}
                      </Text>
                    )}
                  </View>
                  
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                    <Text style={{ 
                      fontFamily: isUnread ? 'Inter-SemiBold' : 'Inter-Regular', 
                      fontSize: 13, 
                      color: isUnread ? colors.text.primary : colors.text.muted,
                      flex: 1,
                      marginRight: 8
                    }} numberOfLines={1}>
                      {item.lastMessage?.content || t('messages.noMessages')}
                    </Text>
                    
                    {isUnread && (
                      <View style={{
                        backgroundColor: colors.primary.default,
                        borderRadius: 10,
                        minWidth: 20,
                        height: 20,
                        paddingHorizontal: 6,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}>
                        <Text style={{ fontFamily: 'Inter-Bold', fontSize: 11, color: '#FFFFFF' }}>
                          {item.unreadCount}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </View>
  );
}
