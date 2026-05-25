import React from 'react';
import { View, ScrollView, SafeAreaView, ViewProps, Platform, KeyboardAvoidingView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ScreenProps extends ViewProps {
  children: React.ReactNode;
  scrollable?: boolean;
  safeArea?: boolean;
  withKeyboard?: boolean;
  bg?: string;
}

export const Screen: React.FC<ScreenProps> = ({
  children,
  scrollable = false,
  safeArea = true,
  withKeyboard = false,
  bg = 'bg-background',
  className = '',
  ...props
}) => {
  const insets = useSafeAreaInsets();

  const Wrapper = safeArea ? SafeAreaView : View;
  const ScrollOrView = scrollable ? ScrollView : View;

  const content = (
    <Wrapper className={`flex-1 ${bg} ${className}`} {...props}>
      <ScrollOrView
        className="flex-1"
        contentContainerStyle={scrollable ? { flexGrow: 1, paddingBottom: insets.bottom + 20 } : undefined}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollOrView>
    </Wrapper>
  );

  if (withKeyboard) {
    return (
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {content}
      </KeyboardAvoidingView>
    );
  }

  return content;
};
