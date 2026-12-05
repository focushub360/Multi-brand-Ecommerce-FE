import React from 'react';
import LegalPageLayout from '../../components/legal/LegalPageLayout';

const SECTIONS = [
  {
    heading: 'Product Authenticity & Quality',
    paragraphs: [
      'All authorized dealers on GROVE must list only genuine, commercially compliant products within their approved primary category.'
    ],
    bullets: [
      'Counterfeit, expired, or misrepresented agricultural, electronics, automotive, or grocery items are strictly prohibited.',
      'Product titles, technical specifications, MRP, selling price, GST rate, and stock counts must be accurate and kept up to date.'
    ]
  },
  {
    heading: 'Order Fulfillment & SLA Compliance',
    bullets: [
      'Dealers must process and dispatch confirmed orders within their stated operating hours and regional SLA targets.',
      'Valid tracking numbers and accurate status updates (Processing, Packed, Shipped, Delivered) must be recorded promptly.',
      'Repeated unfulfilled orders or excessive cancellations may result in temporary store pause or account suspension.'
    ]
  },
  {
    heading: 'KYC, Tax & Banking Integrity',
    paragraphs: [
      'Dealers must provide truthful GSTIN, business registration, warehouse address, and settlement bank account details. Any attempt to submit falsified documents or redirect payouts to unauthorized accounts will result in immediate termination.'
    ]
  },
  {
    heading: 'Fair Pricing & Customer Conduct',
    paragraphs: [
      'Dealers must honor confirmed order prices, respond respectfully to customer support escalations, and refrain from off-platform solicitation of GROVE buyers.'
    ]
  }
];

export default function DealerCodeOfConductPage() {
  return (
    <LegalPageLayout
      title="Dealer Code of Conduct"
      subtitle="Commercial integrity, product authenticity, and fulfillment standards expected from every GROVE partner."
      lastUpdated="December 2026"
      badge="Dealer Compliance"
      sections={SECTIONS}
    />
  );
}
