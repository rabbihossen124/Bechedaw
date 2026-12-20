export const SITE_CONFIG = {
  name: 'Bechedaw.com',
  tagline: 'Community Buy & Sell Marketplace for Pre-Owned Goods',
  announcement: 'Welcome to Bechedaw.com — Verified Pre-Owned Marketplace',
  email: 'support@bechedaw.com',
  phone: '+880 1700-000000',
  address: 'House 12, Road 5, Dhanmondi, Dhaka 1205',
};

export const NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Browse Listings', href: '/listings' },
  { label: 'Categories', href: '/categories' },
  { label: 'About Us', href: '/about' },
  { label: 'Contact', href: '/contact' },
] as const;

export const CONDITION_OPTIONS = [
  { value: 'new', label: 'New' },
  { value: 'like-new', label: 'Like New' },
  { value: 'used', label: 'Used' },
  { value: 'refurbished', label: 'Refurbished' },
] as const;

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'views', label: 'Most Popular' },
] as const;
