export type UserRole = 'admin' | 'user' | 'seller';
export type SellerStatus = 'pending' | 'approved' | 'rejected';
export type ListingCondition = 'new' | 'like-new' | 'used' | 'refurbished';
export type ListingStatus = 'pending' | 'approved' | 'rejected' | 'sold' | 'active';
export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';
export type PaymentStatus = 'unpaid' | 'paid' | 'failed' | 'refunded';

export interface IUser {
  id: string;
  _id?: string;
  name: string;
  email: string;
  profileImage?: string;
  phone?: string;
  address?: string;
  role: UserRole;
  sellerStatus?: SellerStatus;
  businessName?: string;
  businessDescription?: string;
  isBanned?: boolean;
  wishlist?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ICategory {
  _id: string;
  name: string;
  description?: string;
  image?: string;
  parentId?: string | null;
  parentName?: string | null;
  isActive: boolean;
  listingCount?: number;
  createdAt?: string;
}

export interface ISellerSummary {
  _id: string;
  name: string;
  businessName?: string;
  businessDescription?: string;
  profileImage?: string;
  address?: string;
  averageRating?: number;
  reviewCount?: number;
  createdAt?: string;
}

export interface IListing {
  _id: string;
  title: string;
  description: string;
  images: string[];
  price: number;
  categoryId: string;
  condition: ListingCondition;
  location: string;
  sellerId: string;
  status: ListingStatus;
  stock?: number;
  isFeatured: boolean;
  views: number;
  createdAt: string;
  updatedAt?: string;
  category?: {
    _id: string;
    name: string;
    description?: string;
  };
  seller?: ISellerSummary;
  reviews?: IReview[];
}

export interface IOrder {
  _id: string;
  buyerId: string;
  sellerId: string;
  listingId: string;
  amount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  shippingAddress: string;
  createdAt: string;
  updatedAt?: string;
  listing?: Partial<IListing>;
  buyer?: Partial<IUser>;
  seller?: Partial<IUser>;
  hasReview?: boolean;
  payment?: IPayment | null;
}

export interface IPayment {
  _id: string;
  orderId: string;
  transactionId: string;
  amount: number;
  currency?: string;
  method: string;
  status: Exclude<PaymentStatus, 'unpaid'> | 'pending';
  orderStatus?: OrderStatus;
  createdAt: string;
  listing?: Partial<IListing>;
  buyer?: Partial<IUser>;
  seller?: Partial<IUser>;
}

export interface IReview {
  _id: string;
  orderId: string;
  reviewerId: string;
  sellerId: string;
  listingId: string;
  rating: number;
  comment: string;
  createdAt: string;
  reviewer?: {
    _id: string;
    name: string;
    profileImage?: string;
  };
  seller?: {
    _id: string;
    name: string;
    businessName?: string;
  };
  listing?: {
    _id: string;
    title: string;
    images?: string[];
  };
}

export interface ISellerApplication {
  _id: string;
  userId: string;
  businessName: string;
  businessDescription: string;
  nidOrDocument: string;
  status: SellerStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
  applicant?: Partial<IUser>;
}

export interface IPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
