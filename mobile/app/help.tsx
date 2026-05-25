import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  ScrollView, 
  Platform, 
  Linking, 
  Modal, 
  TextInput, 
  FlatList, 
  KeyboardAvoidingView,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';

import { colors } from '../src/theme/colors';
import { useLanguageStore } from '../src/store/languageStore';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
}

export default function HelpScreen() {
  const router = useRouter();
  const { t, language } = useLanguageStore();

  const [showChatSim, setShowChatSim] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputVal, setInputVal] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  const faqs = [
    { q: t('help.faq1.q'), a: t('help.faq1.a') },
    { q: t('help.faq2.q'), a: t('help.faq2.a') },
    { q: t('help.faq3.q'), a: t('help.faq3.a') },
  ];

  // Initialize bot greeting when modal opens
  useEffect(() => {
    if (showChatSim) {
      const greeting = language === 'ru' 
        ? 'Приветствуем в REVIVO Support! 👋 Я ваш виртуальный помощник. Чем могу помочь? Вы можете спросить про вывод средств, отмену покупки или безопасную сделку.'
        : 'Welcome to REVIVO Support! 👋 I am your virtual assistant. How can I help you today? You can ask about withdrawals, cancellations, or secure transactions.';
      
      setMessages([
        {
          id: 'welcome',
          text: greeting,
          sender: 'bot',
          timestamp: new Date(),
        }
      ]);
    }
  }, [showChatSim, language]);

  // Autoscroll to bottom
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages, isTyping]);

  const handleSend = () => {
    if (!inputVal.trim()) return;

    const userText = inputVal.trim();
    const newUserMsg: Message = {
      id: Date.now().toString(),
      text: userText,
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, newUserMsg]);
    setInputVal('');
    setIsTyping(true);

    // Bot response logic
    setTimeout(() => {
      let botText = '';
      const textLower = userText.toLowerCase();

      if (language === 'ru') {
        if (textLower.includes('вывод') || textLower.includes('деньги') || textLower.includes('баланс')) {
          botText = 'Для вывода средств перейдите в меню "Кошелек" в вашем профиле, нажмите кнопку "Вывести средства", введите сумму и реквизиты. Деньги зачисляются в течение 3 рабочих дней!';
        } else if (textLower.includes('отмен') || textLower.includes('вернуть')) {
          botText = 'Вы можете отменить покупку в любое время до подтверждения продавцом передачи товара. Перейдите во вкладку "История покупок" для управления вашими заказами.';
        } else if (textLower.includes('безопас') || textLower.includes('сделк') || textLower.includes('скам')) {
          botText = 'REVIVO использует систему безопасных сделок. Средства покупателя удерживаются на эскроу-счете и переводятся продавцу только после подтверждения передачи покупателем.';
        } else {
          botText = 'Спасибо за ваше сообщение! Ваш запрос передан дежурному специалисту поддержки. Мы свяжемся с вами здесь или по электронной почте в течение 10-15 минут. 👩‍💻';
        }
      } else {
        if (textLower.includes('withdraw') || textLower.includes('money') || textLower.includes('balance') || textLower.includes('payout')) {
          botText = 'To withdraw funds, go to the "Wallet" menu in your profile, press "Withdraw Funds", enter the amount and details. Payouts are credited within 3 business days!';
        } else if (textLower.includes('cancel') || textLower.includes('refund')) {
          botText = 'You can cancel your order at any time before the seller confirms the item transfer. Manage your active orders in your "Purchase History" tab.';
        } else if (textLower.includes('secure') || textLower.includes('safe') || textLower.includes('trust')) {
          botText = 'REVIVO operates on a secure escrow model. The buyer\'s payment is held safely by us and only released to the seller after the buyer confirms receipt.';
        } else {
          botText = 'Thank you for your message! Your ticket has been routed to a support representative. We will contact you in this chat or via email within 10-15 minutes. 👩‍💻';
        }
      }

      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        text: botText,
        sender: 'bot',
        timestamp: new Date(),
      }]);
      setIsTyping(false);
    }, 1500);
  };

  const renderMessageItem = ({ item }: { item: Message }) => {
    const isMe = item.sender === 'user';
    return (
      <View style={{
        alignSelf: isMe ? 'flex-end' : 'flex-start',
        backgroundColor: isMe ? colors.primary.default : '#F3F4F6',
        borderRadius: 16,
        borderBottomRightRadius: isMe ? 2 : 16,
        borderBottomLeftRadius: isMe ? 16 : 2,
        paddingHorizontal: 16,
        paddingVertical: 10,
        marginVertical: 4,
        maxWidth: '80%',
      }}>
        <Text style={{
          fontFamily: 'Inter-Regular',
          fontSize: 14,
          color: isMe ? '#FFF' : colors.text.primary,
          lineHeight: 20,
        }}>
          {item.text}
        </Text>
        <Text style={{
          fontFamily: 'Inter-Regular',
          fontSize: 9,
          color: isMe ? 'rgba(255,255,255,0.7)' : colors.text.muted,
          alignSelf: 'flex-end',
          marginTop: 4,
        }}>
          {item.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      {/* Header */}
      <View style={{
        flexDirection: 'row', alignItems: 'center',
        paddingTop: 52, paddingBottom: 14, paddingHorizontal: 16,
        borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
        backgroundColor: '#FFF',
      }}>
        <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
          <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 18, color: colors.text.primary }}>
          {t('help.title')}
        </Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20 }}>
        {/* Contact Support Block */}
        <View style={{
          backgroundColor: '#F9FAFB',
          borderRadius: 20,
          padding: 24,
          marginBottom: 32,
          alignItems: 'center',
          borderWidth: 1,
          borderColor: '#E5E7EB',
        }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primary.transparent, justifyContent: 'center', alignItems: 'center', marginBottom: 16 }}>
            <Ionicons name="headset-outline" size={32} color={colors.primary.default} />
          </View>
          <Text style={{ fontFamily: 'Inter-Bold', fontSize: 20, color: colors.text.primary, marginBottom: 8 }}>
            {t('help.contactTitle')}
          </Text>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.text.secondary, textAlign: 'center', marginBottom: 20, paddingHorizontal: 10 }}>
            {t('help.contactSub')}
          </Text>
          
          <View style={{ flexDirection: 'row', width: '100%' }}>
            <TouchableOpacity 
              onPress={() => Linking.openURL('mailto:support@revivo.com').catch(() => {
                Toast.show({ type: 'error', text1: 'Error', text2: 'Could not open mail app' });
              })}
              style={{
                flex: 1,
                backgroundColor: colors.primary.default,
                paddingVertical: 14, borderRadius: 14,
                alignItems: 'center',
                marginRight: 8,
                shadowColor: colors.primary.default,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.15,
                shadowRadius: 6,
                elevation: 3,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="mail" size={18} color="#FFF" style={{ marginRight: 6 }} />
                <Text style={{ fontFamily: 'Inter-Bold', fontSize: 14, color: '#FFF' }}>Email</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity 
              onPress={() => setShowChatSim(true)}
              style={{
                flex: 1,
                backgroundColor: colors.background.paper,
                paddingVertical: 14, borderRadius: 14,
                alignItems: 'center',
                marginLeft: 8,
                borderWidth: 1,
                borderColor: colors.border.dark,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="chatbubbles" size={18} color={colors.primary.default} style={{ marginRight: 6 }} />
                <Text style={{ fontFamily: 'Inter-Bold', fontSize: 14, color: colors.primary.default }}>Live Chat</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* FAQs */}
        <Text style={{ fontFamily: 'Inter-Bold', fontSize: 20, color: colors.text.primary, marginBottom: 16 }}>
          {t('help.faqTitle')}
        </Text>
        
        {faqs.map((faq, idx) => (
          <View key={idx} style={{
            marginBottom: 16,
            borderBottomWidth: 1,
            borderBottomColor: '#F3F4F6',
            paddingBottom: 16,
          }}>
            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 16, color: colors.text.primary, marginBottom: 8 }}>
              {faq.q}
            </Text>
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.text.secondary, lineHeight: 22 }}>
              {faq.a}
            </Text>
          </View>
        ))}
      </ScrollView>

      {/* Live Support Chat Modal */}
      <Modal visible={showChatSim} animationType="slide" transparent={false}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : undefined} 
          style={{ flex: 1, backgroundColor: '#FFF' }}
        >
          {/* Modal Header */}
          <View style={{
            flexDirection: 'row', alignItems: 'center',
            paddingTop: 52, paddingBottom: 14, paddingHorizontal: 16,
            borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
            backgroundColor: '#FFF',
          }}>
            <TouchableOpacity onPress={() => setShowChatSim(false)} style={{ marginRight: 16 }}>
              <Ionicons name="close" size={26} color={colors.text.primary} />
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: 'Inter-Bold', fontSize: 16, color: colors.text.primary }}>
                REVIVO Support Bot
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.status.success, marginRight: 6 }} />
                <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.text.muted }}>
                  {language === 'ru' ? 'Онлайн' : 'Online'}
                </Text>
              </View>
            </View>
          </View>

          {/* Messages list */}
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={item => item.id}
            renderItem={renderMessageItem}
            contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
            ListFooterComponent={
              isTyping ? (
                <View style={{
                  alignSelf: 'flex-start',
                  backgroundColor: '#F3F4F6',
                  borderRadius: 16,
                  borderBottomLeftRadius: 2,
                  paddingHorizontal: 16,
                  paddingVertical: 10,
                  marginVertical: 4,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}>
                  <ActivityIndicator size="small" color={colors.text.muted} style={{ marginRight: 8 }} />
                  <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.text.muted }}>
                    {language === 'ru' ? 'Печатает...' : 'Typing...'}
                  </Text>
                </View>
              ) : null
            }
          />

          {/* Quick FAQ Suggestion Tags */}
          <View style={{
            flexDirection: 'row',
            paddingHorizontal: 16,
            paddingVertical: 8,
            backgroundColor: '#F9FAFB',
            borderTopWidth: 1,
            borderTopColor: '#F3F4F6',
          }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {[
                { label: language === 'ru' ? '💸 Вывод денег' : '💸 Withdraw funds', q: language === 'ru' ? 'Как вывести деньги?' : 'How do I withdraw money?' },
                { label: language === 'ru' ? '🛡️ Безопасная сделка' : '🛡️ Safe Escrow', q: language === 'ru' ? 'Как работает безопасная сделка?' : 'How does secure payment work?' },
                { label: language === 'ru' ? '❌ Отмена заказа' : '❌ Cancel order', q: language === 'ru' ? 'Как отменить покупку?' : 'How to cancel purchase?' }
              ].map((tag, i) => (
                <TouchableOpacity 
                  key={i}
                  onPress={() => {
                    setInputVal(tag.q);
                  }}
                  style={{
                    backgroundColor: '#FFF',
                    borderWidth: 1,
                    borderColor: colors.border.dark,
                    borderRadius: 20,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    marginRight: 8,
                  }}
                >
                  <Text style={{ fontFamily: 'Inter-Medium', fontSize: 12, color: colors.text.secondary }}>
                    {tag.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Input field */}
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderTopWidth: 1,
            borderTopColor: '#F3F4F6',
            backgroundColor: '#FFF',
          }}>
            <TextInput
              value={inputVal}
              onChangeText={setInputVal}
              placeholder={language === 'ru' ? 'Задайте вопрос...' : 'Ask a question...'}
              style={{
                flex: 1,
                backgroundColor: '#F3F4F6',
                borderRadius: 20,
                paddingHorizontal: 16,
                paddingVertical: 10,
                fontFamily: 'Inter-Regular',
                fontSize: 14,
                color: colors.text.primary,
                maxHeight: 100,
              }}
              multiline
            />
            <TouchableOpacity 
              onPress={handleSend}
              disabled={!inputVal.trim()}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: inputVal.trim() ? colors.primary.default : '#F3F4F6',
                justifyContent: 'center',
                alignItems: 'center',
                marginLeft: 10,
              }}
            >
              <Ionicons 
                name="send" 
                size={18} 
                color={inputVal.trim() ? '#FFF' : colors.text.muted} 
              />
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
