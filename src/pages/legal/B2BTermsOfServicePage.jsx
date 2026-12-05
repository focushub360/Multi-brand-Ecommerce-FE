import React from 'react';
import LegalPageLayout from '../../components/legal/LegalPageLayout';

const SECTIONS = [
  {
    heading: 'Dealer Onboarding & Verification',
    paragraphs: [
      'Submitting a dealer application does not guarantee onboarding. GROVE Operations reviews business credentials, GSTIN, and category alignment before issuing temporary portal credentials.'
    ],
    bullets: [
      'Approved applicants must complete first-time password setup, submit settlement bank details, and confirm their dealership profile.',
      'Full marketplace listing and payout eligibility activates only after GROVE Administration verifies KYC and bank details.'
    ]
  },
  {
    heading: 'Category Authorization & Catalog Control',
    paragraphs: [
      'Each dealer is authorized to publish and edit products strictly within their approved primary category. GROVE reserves the right to moderate, delist, or archive listings that violate quality or pricing rules.'
    ]
  },
  {
    heading: 'Commission, Escrow & Settlements',
    bullets: [
      'Platform commission is deducted according to the dealer’s assigned category/take-rate upon order settlement.',
      'Order funds are held in escrow until delivery confirmation and settled on a rolling T+2 business day schedule to the verified bank account.',
      'GROVE may place a temporary payout hold during active fraud reviews or unresolved customer disputes.'
    ]
  },
  {
    heading: 'Account Suspension & Termination',
    paragraphs: [
      'GROVE may suspend or terminate dealer access for breach of these B2B Terms, the Dealer Code of Conduct, or applicable Indian commercial and tax laws.'
    ]
  }
];

export default function B2BTermsOfServicePage() {
  return (
    <LegalPageLayout
      title="B2B Terms of Service"
      subtitle="Commercial terms governing authorized dealerships, catalog operations, escrow settlements, and platform fees on GROVE."
      lastUpdated="December 2026"
      badge="B2B Partner Agreement"
      sections={SECTIONS}
    />
  );
}
