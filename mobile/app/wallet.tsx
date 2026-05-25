import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  ScrollView, 
  Platform, 
  ActivityIndicator, 
  Modal, 
  TextInput,
  KeyboardAvoidingView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';

import api from '../src/services/api';
import { colors } from '../src/theme/colors';
import { useLanguageStore } from '../src/store/languageStore';
import { useAuthStore } from '../src/store/authStore';

interface Transaction {
  _id: string;
  type: 'deposit' | 'withdrawal' | 'sale' | 'purchase' | 'refund' | 'fee' | 'payout';
  amount: number;
  currency: string;
  description: string;
  status: 'pending' | 'completed' | 'failed';
  createdAt: string;
  relatedPayment?: {
    listing?: {
      title: string;
      price: number;
      images?: string[];
    };
  };
}

export default function WalletScreen() {
  const router = useRouter();
  const { t, language } = useLanguageStore();
  const { user, setUser } = useAuthStore();

  const [balance, setBalance] = useState<number>(user?.wallet?.balance || 0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Withdrawal modal states
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [withdrawLoading, setWithdrawLoading] = useState(false);

  useEffect(() => {
    fetchWalletData();
  }, []);

  const fetchWalletData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/payments/wallet');
      if (res.data?.success) {
        const wallet = res.data.data.wallet;
        setBalance(wallet.balance || 0);
        setTransactions(res.data.data.recentTransactions || []);
        
        // Update user state in authStore to keep profile in sync
        if (user) {
          setUser({
            ...user,
            wallet: {
              ...user.wallet,
              balance: wallet.balance || 0,
            }
          });
        }
      }
    } catch (err: any) {
      console.error('Failed to load wallet data:', err?.response?.data || err.message);
      Toast.show({
        type: 'error',
        text1: language === 'ru' ? 'Ошибка загрузки кошелька' : 'Failed to load wallet',
        text2: err?.response?.data?.message || err.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async () => {
    const amount = parseFloat(withdrawAmount);
    if (isNaN(amount) || amount <= 0) {
      Toast.show({
        type: 'error',
        text1: language === 'ru' ? 'Некорректная сумма' : 'Invalid amount',
      });
      return;
    }

    if (amount > balance) {
      Toast.show({
        type: 'error',
        text1: language === 'ru' ? 'Недостаточно средств' : 'Insufficient balance',
      });
      return;
    }

    if (cardNumber.replace(/\s/g, '').length < 16) {
      Toast.show({
        type: 'error',
        text1: language === 'ru' ? 'Некорректная карта' : 'Invalid card number',
        text2: language === 'ru' ? 'Введите 16 цифр номера карты' : 'Please enter a 16-digit card number',
      });
      return;
    }

    try {
      setWithdrawLoading(true);
      const res = await api.post('/payments/withdraw', { amount });
      if (res.data?.success) {
        Toast.show({
          type: 'success',
          text1: t('wallet.withdrawSuccess'),
          text2: t('wallet.withdrawSuccessSub'),
        });
        
        setShowWithdrawModal(false);
        setWithdrawAmount('');
        setCardNumber('');
        
        // Refresh wallet data to pull the updated balance and transaction
        fetchWalletData();
      }
    } catch (err: any) {
      Toast.show({
        type: 'error',
        text1: language === 'ru' ? 'Ошибка вывода' : 'Withdrawal failed',
        text2: err?.response?.data?.message || err.message,
      });
    } finally {
      setWithdrawLoading(false);
    }
  };

  const formatCardNumber = (text: string) => {
    // format as 1234 5678 1234 5678
    const cleaned = text.replace(/\D/g, '');
    const match = cleaned.match(/.{1,4}/g);
    return match ? match.join(' ').substring(0, 19) : cleaned;
  };

  const formatTransactionDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString(language === 'ru' ? 'ru-RU' : 'en-US', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getTransactionStyles = (tx: Transaction) => {
    const isIncoming = ['deposit', 'sale', 'refund'].includes(tx.type);
    
    let iconName: any = 'cash-outline';
    let iconColor = colors.status.success;
    let bgColor = colors.status.successLight;
    let sign = '+';
    let label = tx.description;

    if (tx.type === 'sale') {
      iconName = 'trending-up';
      iconColor = colors.status.success;
      bgColor = colors.status.successLight;
      if (tx.relatedPayment?.listing?.title) {
        label = language === 'ru' 
          ? `Продажа: ${tx.relatedPayment.listing.title}` 
          : `Sale: ${tx.relatedPayment.listing.title}`;
      }
    } else if (tx.type === 'purchase') {
      iconName = 'trending-down';
      iconColor = colors.status.error;
      bgColor = colors.status.errorLight;
      sign = '-';
      if (tx.relatedPayment?.listing?.title) {
        label = language === 'ru' 
          ? `Покупка: ${tx.relatedPayment.listing.title}` 
          : `Purchase: ${tx.relatedPayment.listing.title}`;
      }
    } else if (tx.type === 'withdrawal') {
      iconName = 'card-outline';
      iconColor = colors.status.error;
      bgColor = colors.status.errorLight;
      sign = '-';
      label = language === 'ru' ? 'Вывод средств на карту' : 'Withdrawal to card';
    } else if (tx.type === 'refund') {
      iconName = 'refresh-outline';
      iconColor = colors.status.info;
      bgColor = colors.status.infoLight;
      label = language === 'ru' ? 'Возврат средств' : 'Refund credited';
    }

    return { iconName, iconColor, bgColor, sign, label, isIncoming };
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
          {t('wallet.title')}
        </Text>
      </View>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={colors.primary.default} />
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20 }}>
          {/* Balance Card */}
          <View style={{
            backgroundColor: colors.primary.default,
            borderRadius: 24,
            padding: 24,
            shadowColor: colors.primary.default,
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.3,
            shadowRadius: 16,
            elevation: 10,
            marginBottom: 32,
          }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={{ fontFamily: 'Inter-Medium', fontSize: 15, color: 'rgba(255,255,255,0.8)' }}>
                {t('wallet.balance')}
              </Text>
              <Ionicons name="wallet-outline" size={24} color="#FFF" />
            </View>
            <Text style={{ fontFamily: 'Inter-Bold', fontSize: 36, color: '#FFF', marginBottom: 24 }}>
              ${balance.toFixed(2)}
            </Text>
            <TouchableOpacity
              onPress={() => setShowWithdrawModal(true)}
              style={{
                backgroundColor: '#FFF',
                borderRadius: 12,
                paddingVertical: 14,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontFamily: 'Inter-Bold', fontSize: 15, color: colors.primary.default }}>
                {t('wallet.withdraw')}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Transactions */}
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 18, color: colors.text.primary, marginBottom: 16 }}>
            {t('wallet.transactions')}
          </Text>
          
          {transactions.length === 0 ? (
            <View style={{ alignItems: 'center', marginTop: 40 }}>
              <Ionicons name="receipt-outline" size={64} color={colors.border.dark} />
              <Text style={{ fontFamily: 'Inter-Medium', fontSize: 15, color: colors.text.muted, marginTop: 16 }}>
                {t('wallet.empty')}
              </Text>
            </View>
          ) : (
            transactions.map((tx) => {
              const { iconName, iconColor, bgColor, sign, label, isIncoming } = getTransactionStyles(tx);
              return (
                <View 
                  key={tx._id} 
                  style={{
                    flexDirection: 'row', 
                    alignItems: 'center', 
                    paddingVertical: 14,
                    borderBottomWidth: 1, 
                    borderBottomColor: '#F3F4F6'
                  }}
                >
                  <View style={{ 
                    width: 44, 
                    height: 44, 
                    borderRadius: 12, 
                    backgroundColor: bgColor, 
                    justifyContent: 'center', 
                    alignItems: 'center', 
                    marginRight: 14 
                  }}>
                    <Ionicons name={iconName} size={20} color={iconColor} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.text.primary }} numberOfLines={1}>
                      {label}
                    </Text>
                    <Text style={{ fontFamily: 'Inter-Regular', fontSize: 11, color: colors.text.muted, marginTop: 4 }}>
                      {formatTransactionDate(tx.createdAt)}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ 
                      fontFamily: 'Inter-Bold', 
                      fontSize: 15, 
                      color: isIncoming ? colors.status.success : colors.text.primary 
                    }}>
                      {sign}${Math.abs(tx.amount).toFixed(2)}
                    </Text>
                    <View style={{ 
                      flexDirection: 'row', 
                      alignItems: 'center', 
                      marginTop: 4 
                    }}>
                      <View style={{ 
                        width: 6, 
                        height: 6, 
                        borderRadius: 3, 
                        backgroundColor: tx.status === 'completed' ? colors.status.success : colors.status.warning,
                        marginRight: 4 
                      }} />
                      <Text style={{ fontFamily: 'Inter-Regular', fontSize: 10, color: colors.text.muted }}>
                        {tx.status === 'completed' 
                          ? (language === 'ru' ? 'Выполнено' : 'Completed') 
                          : (language === 'ru' ? 'В обработке' : 'Pending')}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      )}

      {/* Payout Modal */}
      <Modal visible={showWithdrawModal} animationType="slide" transparent>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : undefined} 
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}
        >
          <TouchableOpacity 
            activeOpacity={1} 
            onPress={() => !withdrawLoading && setShowWithdrawModal(false)} 
            style={{ flex: 1 }} 
          />
          <View style={{
            backgroundColor: '#FFF',
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            padding: 24,
            paddingBottom: Platform.OS === 'ios' ? 40 : 24,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: -10 },
            shadowOpacity: 0.15,
            shadowRadius: 16,
            elevation: 10,
          }}>
            {/* Modal Header */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <Text style={{ fontFamily: 'Inter-Bold', fontSize: 20, color: colors.text.primary }}>
                {t('wallet.withdrawTitle')}
              </Text>
              <TouchableOpacity onPress={() => setShowWithdrawModal(false)} disabled={withdrawLoading}>
                <Ionicons name="close" size={26} color={colors.text.muted} />
              </TouchableOpacity>
            </View>

            {/* Input Payout Amount */}
            <Text style={{ fontFamily: 'Inter-Medium', fontSize: 13, color: colors.text.secondary, marginBottom: 8 }}>
              {language === 'ru' ? 'Сумма для вывода' : 'Amount to withdraw'}
            </Text>
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: '#F3F4F6',
              borderRadius: 14,
              paddingHorizontal: 16,
              marginBottom: 16,
              borderWidth: 1,
              borderColor: colors.border.dark,
            }}>
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 18, color: colors.text.secondary, marginRight: 4 }}>$</Text>
              <TextInput
                value={withdrawAmount}
                onChangeText={setWithdrawAmount}
                placeholder="0.00"
                keyboardType="decimal-pad"
                editable={!withdrawLoading}
                style={{
                  flex: 1,
                  paddingVertical: 14,
                  fontFamily: 'Inter-Bold',
                  fontSize: 18,
                  color: colors.text.primary,
                }}
              />
              <TouchableOpacity 
                onPress={() => setWithdrawAmount(balance.toFixed(2))}
                style={{
                  backgroundColor: colors.primary.transparent,
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 8,
                }}
              >
                <Text style={{ fontFamily: 'Inter-Bold', fontSize: 12, color: colors.primary.default }}>
                  {language === 'ru' ? 'Все' : 'Max'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Card Info Input */}
            <Text style={{ fontFamily: 'Inter-Medium', fontSize: 13, color: colors.text.secondary, marginBottom: 8 }}>
              {language === 'ru' ? 'Номер банковской карты' : 'Card number'}
            </Text>
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: '#F3F4F6',
              borderRadius: 14,
              paddingHorizontal: 16,
              marginBottom: 24,
              borderWidth: 1,
              borderColor: colors.border.dark,
            }}>
              <Ionicons name="card-outline" size={20} color={colors.text.secondary} style={{ marginRight: 10 }} />
              <TextInput
                value={cardNumber}
                onChangeText={(val) => setCardNumber(formatCardNumber(val))}
                placeholder="0000 0000 0000 0000"
                keyboardType="number-pad"
                maxLength={19}
                editable={!withdrawLoading}
                style={{
                  flex: 1,
                  paddingVertical: 14,
                  fontFamily: 'Inter-Medium',
                  fontSize: 16,
                  color: colors.text.primary,
                }}
              />
            </View>

            {/* Payout Information Text */}
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 24, backgroundColor: '#FEF3C7', padding: 12, borderRadius: 12 }}>
              <Ionicons name="information-circle-outline" size={20} color="#D97706" style={{ marginRight: 8 }} />
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 11, color: '#B45309', flex: 1, lineHeight: 16 }}>
                {t('wallet.withdrawSuccessSub')}
              </Text>
            </View>

            {/* Submit Payout Button */}
            <TouchableOpacity
              onPress={handleWithdraw}
              disabled={withdrawLoading}
              style={{
                backgroundColor: colors.primary.default,
                borderRadius: 16,
                paddingVertical: 16,
                alignItems: 'center',
                shadowColor: colors.primary.default,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.2,
                shadowRadius: 8,
                elevation: 4,
              }}
            >
              {withdrawLoading ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Text style={{ fontFamily: 'Inter-Bold', fontSize: 16, color: '#FFF' }}>
                  {language === 'ru' ? 'Вывести средства' : 'Withdraw Funds'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
