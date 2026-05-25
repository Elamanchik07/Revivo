import React from 'react';

// Stripe is not supported on Web out-of-the-box in this setup.
export const StripeWrapper = ({ children }: any) => {
  return <>{children}</>;
};
