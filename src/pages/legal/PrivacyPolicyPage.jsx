import React from 'react';
import LegalPageLayout from '../../components/legal/LegalPageLayout';

const SECTIONS = [
  {
    heading: 'Information We Collect',
    paragraphs: [
      'GROVE Marketplace collects information you provide directly when creating a customer account, applying as an authorized dealer, placing orders, or contacting support.'
    ],
    bullets: [
      'Customer account details: name, email address, phone number, delivery addresses, and order history.',
      'Dealer onboarding & KYC details: business name, GSTIN, PAN, warehouse address, district/state, and bank settlement account details.',
      'Technical & session data: authentication tokens, device/browser metadata, and security audit logs to protect against unauthorized access.'
    ]
  },
  {
    heading: 'How We Use Your Information',
    bullets: [
      'Process orders, coordinate regional dealer fulfillment, and provide live shipment tracking.',
      'Verify commercial eligibility, GSTIN compliance, and settlement bank accounts for authorized dealers.',
      'Send transactional updates, password setup credentials, and support ticket responses.',
      'Detect and prevent fraud, unauthorized token reuse, and policy violations.'
    ]
  },
  {
    heading: 'Data Sharing & Protection',
    paragraphs: [
      'We do not sell personal or commercial data to third parties. Order delivery details are shared only with the fulfilling dealer and logistics partners strictly for order dispatch and support. Sensitive credentials such as passwords are encrypted using industry-standard hashing, and settlement bank details are locked once verified.'
    ]
  },
  {
    heading: 'Cookies & Authentication Tokens',
    paragraphs: [
      'GROVE uses secure HTTP-only cookies and role-scoped session tokens to keep customer, dealer, and administrative sessions authenticated safely.'
    ]
  },
  {
    heading: 'Your Rights & Contact',
    paragraphs: [
      'You may review, update, or request deletion of your account information by contacting GROVE Support through the Help Center or emailing support@grove.com.'
    ]
  }
];

export default function PrivacyPolicyPage() {
  return (
    <LegalPageLayout
      title="Privacy Policy"
      subtitle="How GROVE Marketplace collects, secures, and processes customer and authorized dealer data."
      lastUpdated="December 2026"
      badge="Privacy & Data Protection"
      sections={SECTIONS}
    />
  );
}
