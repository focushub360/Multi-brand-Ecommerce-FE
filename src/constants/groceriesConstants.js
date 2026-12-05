export const PRICE_RANGES = [
  { id: 'all', label: 'All Prices' },
  { id: 'under-300', label: 'Under ₹300', min: 0, max: 300 },
  { id: '300-600', label: '₹300 to ₹600', min: 300, max: 600 },
  { id: '600-1000', label: '₹600 to ₹1,000', min: 600, max: 1000 },
  { id: 'above-1000', label: 'Above ₹1,000', min: 1000, max: Infinity },
];

export const CATEGORIES = [
  'All',
  'Fresh Produce & Vegetables',
  'Grains, Pulses & Rice',
  'Cold-Pressed Oils & Ghee',
  'Spices & Condiments',
  'Dairy & Pantry Staples',
];

export const BRANDS = [
  'All',
  'FreshHarvest Farms',
  'GreenBasket',
  'PurePress Naturals',
  'SpiceRoot',
];

export const GROCERIES_CATEGORY_ITEMS = [
  {
    id: 'Fresh Produce & Vegetables',
    title: 'Fresh Produce & Vegetables',
    image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=400&q=80',
    fallback: '/images/card-groceries.png',
  },
  {
    id: 'Grains, Pulses & Rice',
    title: 'Grains, Pulses & Rice',
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=400&q=80',
    fallback: '/images/card-groceries.png',
  },
  {
    id: 'Cold-Pressed Oils & Ghee',
    title: 'Cold-Pressed Oils & Ghee',
    image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=400&q=80',
    fallback: '/images/card-groceries.png',
  },
  {
    id: 'Spices & Condiments',
    title: 'Spices & Condiments',
    image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=400&q=80',
    fallback: '/images/card-groceries.png',
  },
  {
    id: 'Dairy & Pantry Staples',
    title: 'Dairy & Pantry Staples',
    image: 'https://images.unsplash.com/photo-1599599810769-bcde5a160d32?auto=format&fit=crop&w=400&q=80',
    fallback: '/images/card-groceries.png',
  },
];
