import React from 'react';
import { StripeProvider } from '@stripe/stripe-react-native';

export const StripeWrapper = ({ children, publishableKey }: any) => {
  return (
    <StripeProvider publishableKey={publishableKey}>
      {children}
    </StripeProvider>
  );
};
