import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity,
  ActivityIndicator, KeyboardAvoidingView, Platform, Image,
  SafeAreaView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { io, Socket } from 'socket.io-client';

import api from '../../src/services/api';
import { SOCKET_URL } from '../../src/constants/api';
import { colors } from '../../src/theme/colors';
import { useAuthStore } from '../../src/store/authStore';
import { useLanguageStore } from '../../src/store/languageStore';
import { storage } from '../../src/utils/storage';

export default function ChatScreen() {
  const { id: conversationId } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuthStore();
  const { t } = useLanguageStore();

  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [conversation, setConversation] = useState<any>(null);
  const [sending, setSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false);        // other user typing
  const [socketConnected, setSocketConnected] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const socketRef = useRef<Socket | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetchMessages();
    connectSocket();

    return () => {
      if (socketRef.current) {
        socketRef.current.emit('leave:conversation', { conversationId });
        socketRef.current.disconnect();
      }
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, [conversationId]);

  const connectSocket = async () => {
    try {
      const token = await storage.getItem('accessToken');
      if (!token) return;

      const socket = io(SOCKET_URL, {
        auth: { token },
        // Use polling first (more reliable), then upgrade to websocket
        transports: ['polling', 'websocket'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 5,
        timeout: 10000,
      });

      socket.on('connect', () => {
        setSocketConnected(true);
        socket.emit('join:conversation', { conversationId });
      });

      socket.on('disconnect', () => {
        setSocketConnected(false);
      });

      socket.on('connect_error', (err) => {
        console.warn('Socket connect error:', err.message);
        setSocketConnected(false);
      });

      socket.on('message:new', (message: any) => {
        if (!message?._id) return;
        setMessages(prev => {
          if (prev.some(m => m._id === message._id)) return prev;
          return [...prev, message];
        });
        // Scroll to bottom for new messages
        setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
        // Mark as read
        socket.emit('message:read', { conversationId, messageId: message._id });
      });

      socket.on('typing:update', ({ userId: typingUserId, isTyping: typing }: any) => {
        if (typingUserId !== user?._id) {
          setIsTyping(typing);
        }
      });

      socketRef.current = socket;
    } catch (e) {
      console.error('Socket connection failed:', e);
    }
  };

  const fetchMessages = async () => {
    if (!conversationId) return;
    try {
      const res = await api.get(`/messages/${conversationId}`);
      setMessages(res.data.data.messages || []);
      setConversation(res.data.data.conversation || null);
    } catch (error: any) {
      console.error('Failed to fetch messages:', error?.response?.data || error.message);
    } finally {
      setLoading(false);
    }
  };

  const otherParticipant = conversation?.participants?.find((p: any) => p._id !== user?._id);
  const isOnline = otherParticipant?.lastSeen &&
    (new Date().getTime() - new Date(otherParticipant.lastSeen).getTime()) < 5 * 60 * 1000;

  const handleTyping = useCallback((text: string) => {
    setInputText(text);
    if (!socketRef.current?.connected) return;

    socketRef.current.emit('typing:start', { conversationId });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socketRef.current?.emit('typing:stop', { conversationId });
    }, 1500);
  }, [conversationId]);

  const sendMessage = async () => {
    if (!inputText.trim() || sending) return;

    const text = inputText.trim();
    setInputText('');
    setSending(true);

    // Stop typing indicator
    socketRef.current?.emit('typing:stop', { conversationId });

    try {
      const res = await api.post(`/messages/${conversationId}`, { content: text });
      const newMsg = res.data.data.message;
      setMessages(prev => {
        if (prev.some(m => m._id === newMsg._id)) return prev;
        return [...prev, newMsg];
      });
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (error: any) {
      setInputText(text); // Restore on failure
      console.error('Failed to send message:', error?.response?.data || error.message);
    } finally {
      setSending(false);
    }
  };

  const isMyMessage = (msg: any) => {
    const senderId = typeof msg.sender === 'object' ? msg.sender._id : msg.sender;
    return senderId === user?._id;
  };

  const formatTime = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  const renderMessage = ({ item, index }: { item: any; index: number }) => {
    const isMine = isMyMessage(item);
    const senderName = typeof item.sender === 'object'
      ? `${item.sender.firstName || ''} ${item.sender.lastName || ''}`.trim()
      : '';
    const prevMsg = messages[index - 1];
    const prevSenderId = prevMsg
      ? (typeof prevMsg.sender === 'object' ? prevMsg.sender._id : prevMsg.sender)
      : null;
    const currSenderId = typeof item.sender === 'object' ? item.sender._id : item.sender;
    const showName = !isMine && senderName && prevSenderId !== currSenderId;

    return (
      <View style={{
        alignSelf: isMine ? 'flex-end' : 'flex-start',
        maxWidth: '78%',
        marginBottom: 4,
        marginHorizontal: 16,
        marginTop: showName ? 8 : 2,
      }}>
        {showName && (
          <Text style={{ fontFamily: 'Inter-Medium', fontSize: 11, color: colors.text.muted, marginBottom: 3, marginLeft: 4 }}>
            {senderName}
          </Text>
        )}
        <View style={{
          backgroundColor: isMine ? colors.primary.default : '#F3F4F6',
          borderRadius: 18,
          borderBottomRightRadius: isMine ? 4 : 18,
          borderBottomLeftRadius: isMine ? 18 : 4,
          paddingHorizontal: 16,
          paddingVertical: 10,
        }}>
          <Text style={{
            fontFamily: 'Inter-Regular',
            fontSize: 15,
            color: isMine ? '#FFFFFF' : colors.text.primary,
            lineHeight: 21,
          }}>{item.content}</Text>
        </View>
        <Text style={{
          fontFamily: 'Inter-Regular', fontSize: 10, color: colors.text.muted,
          marginTop: 2, alignSelf: isMine ? 'flex-end' : 'flex-start', marginHorizontal: 4,
        }}>
          {formatTime(item.createdAt)}
        </Text>
      </View>
    );
  };

  const TypingIndicator = () => (
    <View style={{ alignSelf: 'flex-start', marginHorizontal: 16, marginBottom: 8, flexDirection: 'row', alignItems: 'center' }}>
      <View style={{
        backgroundColor: '#F3F4F6', borderRadius: 18, borderBottomLeftRadius: 4,
        paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center',
      }}>
        {[0, 1, 2].map(i => (
          <View key={i} style={{
            width: 6, height: 6, borderRadius: 3, backgroundColor: colors.text.muted,
            marginHorizontal: 2, opacity: 0.6,
          }} />
        ))}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        {/* Header */}
        <View style={{
          flexDirection: 'row', alignItems: 'center',
          paddingHorizontal: 16, paddingVertical: 12,
          borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
          backgroundColor: '#FFF',
        }}>
          <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 12, padding: 4 }}>
            <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
          </TouchableOpacity>

          <View style={{ marginRight: 12, position: 'relative' }}>
            {otherParticipant?.avatar ? (
              <Image
                source={{ uri: otherParticipant.avatar }}
                style={{ width: 40, height: 40, borderRadius: 20 }}
              />
            ) : (
              <View style={{
                width: 40, height: 40, borderRadius: 20,
                backgroundColor: '#FEE2E2', justifyContent: 'center', alignItems: 'center',
              }}>
                <Text style={{ fontFamily: 'Inter-Bold', fontSize: 16, color: colors.primary.default }}>
                  {otherParticipant?.firstName?.[0]?.toUpperCase() || '?'}
                </Text>
              </View>
            )}
            {isOnline && (
              <View style={{
                position: 'absolute', bottom: 0, right: 0,
                width: 12, height: 12, borderRadius: 6,
                backgroundColor: '#10B981', borderWidth: 1.5, borderColor: '#FFFFFF',
              }} />
            )}
          </View>

          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 16, color: colors.text.primary }} numberOfLines={1}>
              {otherParticipant
                ? `${otherParticipant.firstName || ''} ${otherParticipant.lastName || ''}`.trim()
                : t('chat.title')}
            </Text>
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: isOnline ? '#10B981' : colors.text.muted }}>
              {isOnline ? t('chat.online') : t('chat.offline')}
            </Text>
          </View>

          {/* Socket connection indicator */}
          {!socketConnected && (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#EF4444', marginRight: 4 }} />
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 10, color: '#EF4444' }}>
                {t('chat.offline')}
              </Text>
            </View>
          )}
        </View>

        {/* Listing bar */}
        {conversation?.listing && (
          <TouchableOpacity
            onPress={() => router.push(`/listing/${conversation.listing._id}` as any)}
            style={{
              flexDirection: 'row', alignItems: 'center',
              paddingHorizontal: 16, paddingVertical: 10,
              backgroundColor: '#F9FAFB', borderBottomWidth: 1, borderBottomColor: '#E5E7EB',
            }}
          >
            <Image
              source={{ uri: conversation.listing.images?.[0] }}
              style={{ width: 40, height: 40, borderRadius: 8, marginRight: 12 }}
              resizeMode="cover"
            />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 13, color: colors.text.primary }} numberOfLines={1}>
                {conversation.listing.title}
              </Text>
              <Text style={{ fontFamily: 'Inter-Bold', fontSize: 13, color: colors.primary.default }}>
                ${conversation.listing.price}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.text.muted} />
          </TouchableOpacity>
        )}

        {/* Messages */}
        {loading ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <ActivityIndicator size="large" color={colors.primary.default} />
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item, idx) => item._id || `msg-${idx}`}
            renderItem={renderMessage}
            contentContainerStyle={{ paddingVertical: 16, flexGrow: 1 }}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
            onLayout={() => flatListRef.current?.scrollToEnd({ animated: false })}
            ListEmptyComponent={
              <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 80 }}>
                <Ionicons name="chatbubbles-outline" size={60} color={colors.border?.dark || '#DDD'} />
                <Text style={{ fontFamily: 'Inter-Medium', fontSize: 15, color: colors.text.muted, marginTop: 12 }}>
                  {t('chat.empty')}
                </Text>
              </View>
            }
            ListFooterComponent={isTyping ? <TypingIndicator /> : null}
          />
        )}

        {/* Input Bar */}
        <View style={{
          flexDirection: 'row', alignItems: 'flex-end',
          paddingHorizontal: 12, paddingVertical: 10,
          borderTopWidth: 1, borderTopColor: '#F3F4F6',
          backgroundColor: '#FFF',
        }}>
          <TextInput
            style={{
              flex: 1, backgroundColor: '#F3F4F6', borderRadius: 22,
              paddingHorizontal: 16, paddingVertical: Platform.OS === 'ios' ? 10 : 8,
              fontFamily: 'Inter-Regular', fontSize: 15, color: colors.text.primary,
              maxHeight: 100, minHeight: 42,
            }}
            placeholder={t('chat.inputPlaceholder')}
            placeholderTextColor={colors.text.muted}
            value={inputText}
            onChangeText={handleTyping}
            multiline
            returnKeyType="default"
          />
          <TouchableOpacity
            onPress={sendMessage}
            disabled={!inputText.trim() || sending}
            style={{
              width: 42, height: 42, borderRadius: 21,
              backgroundColor: inputText.trim() && !sending ? colors.primary.default : '#E5E7EB',
              justifyContent: 'center', alignItems: 'center', marginLeft: 8,
            }}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <Ionicons name="send" size={18} color="#FFF" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
