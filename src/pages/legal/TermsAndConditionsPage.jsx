import React from 'react';
import LegalPageLayout from '../../components/legal/LegalPageLayout';

const SECTIONS = [
  {
    heading: 'Acceptance of Terms',
    paragraphs: [
      'By accessing GROVE Marketplace, creating an account, or placing an order, you agree to be bound by these Terms & Conditions and our Privacy Policy.'
    ]
  },
  {
    heading: 'Accounts & Security',
    bullets: [
      'You are responsible for maintaining the confidentiality of your login credentials and all activity under your account.',
      'You must provide accurate contact and delivery information when placing orders.'
    ]
  },
  {
    heading: 'Orders, Pricing & Cancellations',
    bullets: [
      'All prices are listed in Indian Rupees (INR) and include applicable taxes unless stated otherwise.',
      'Orders may be cancelled prior to shipment from your My Orders page. Once shipped or delivered, standard return/support procedures apply.',
      'The Buy Again reorder option is available for delivered orders to quickly repurchase previously fulfilled items.'
    ]
  },
  {
    heading: 'Limitation of Liability & Governing Law',
    paragraphs: [
      'GROVE acts as a multi-brand marketplace connecting buyers with verified regional dealers. These terms are governed by the laws of India, and disputes are subject to the jurisdiction of competent courts in India.'
    ]
  }
];

export default function TermsAndConditionsPage() {
  return (
    <LegalPageLayout
      title="Terms & Conditions"
      subtitle="General terms governing customer accounts, marketplace browsing, orders, payments, and support on GROVE."
      lastUpdated="December 2026"
      badge="Marketplace Terms"
      sections={SECTIONS}
    />
  );
}
