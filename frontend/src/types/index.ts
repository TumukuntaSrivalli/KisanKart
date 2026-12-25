export type UserRole = 'FARMER' | 'BUYER' | 'DELIVERY_MANAGER' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: UserRole;
  status: 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'REJECTED';
  language: 'en' | 'te' | 'hi';
  farmerProfile?: FarmerProfile | null;
  buyerProfile?: BuyerProfile | null;
  deliveryProfile?: DeliveryProfile | null;
}

export interface FarmerProfile {
  id: string;
  userId: string;
  farmName: string;
  description?: string;
  state: string;
  district: string;
  mandal?: string;
  village?: string;
  address: string;
  pincode?: string;
  farmSizeAcres?: number;
  primaryCrops: string[];
  verificationStatus: 'UNVERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED';
  verificationDocUrl?: string;
  upiId?: string;
  ratingAvg: number;
  ratingCount: number;
  user?: { id?: string; fullName: string; phone?: string; avatarUrl?: string };
  _count?: { products: number; orders: number; reviews: number };
}

export interface BuyerProfile {
  id: string;
  userId: string;
  businessName: string;
  businessType: string;
  gstNumber?: string;
  description?: string;
  state: string;
  district: string;
  city: string;
  address: string;
  pincode?: string;
  verificationStatus: string;
  user?: { fullName: string; phone?: string; email?: string };
}

export interface DeliveryProfile {
  id: string;
  userId: string;
  vehicleType: string;
  vehicleNumber?: string;
  serviceAreas: string[];
  isAvailable: boolean;
  activeCount: number;
  completedCount: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  iconName?: string;
  imageUrl?: string;
  seasonMonths: number[];
  _count?: { products: number };
}

export interface Product {
  id: string;
  farmerId: string;
  categoryId: string;
  name: string;
  description: string;
  pricePerUnit: number;
  unit: string;
  availableQty: number;
  minOrderQty: number;
  qualityGrade: 'A_PLUS' | 'A' | 'B' | 'ORGANIC';
  harvestDate: string;
  availabilityDate: string;
  seasonMonths: number[];
  state: string;
  district: string;
  location: string;
  status: 'ACTIVE' | 'PAUSED' | 'OUT_OF_STOCK' | 'ARCHIVED';
  isOrganic: boolean;
  createdAt: string;
  category?: Category;
  images: Array<{ id: string; url: string; isPrimary: boolean }>;
  batches?: Array<{ id: string; batchCode: string; harvestDate: string; quantity: number; unit: string; qualityGrade: string; storageNotes?: string }>;
  farmer?: FarmerProfile;
  reviews?: Array<{ id: string; rating: number; comment?: string; createdAt: string; reviewer: { fullName: string } }>;
  groupBuys?: GroupBuyPool[];
}

export interface Offer {
  id: string;
  productId?: string;
  requirementId?: string;
  buyerId: string;
  farmerId: string;
  initiatedBy: UserRole;
  proposedPrice: number;
  currentPrice: number;
  quantity: number;
  unit: string;
  status: 'PENDING' | 'COUNTERED' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED' | 'CONVERTED_TO_ORDER';
  message?: string;
  createdAt: string;
  updatedAt: string;
  product?: Product;
  requirement?: BuyerRequirement;
  buyer?: BuyerProfile;
  farmer?: FarmerProfile;
  history: Array<{
    id: string;
    actorRole: UserRole;
    action: string;
    price: number;
    quantity: number;
    note?: string;
    createdAt: string;
    actor?: { fullName: string; role: UserRole };
  }>;
}

export interface BuyerRequirement {
  id: string;
  buyerId: string;
  categoryId?: string;
  title: string;
  productName: string;
  quantityNeeded: number;
  unit: string;
  preferredMaxPrice?: number;
  requiredByDate: string;
  deliveryDistrict: string;
  deliveryAddress: string;
  notes?: string;
  status: 'OPEN' | 'FULFILLED' | 'CLOSED' | 'CANCELLED';
  createdAt: string;
  buyer?: BuyerProfile;
  category?: Category;
  offers?: Offer[];
}

export interface Order {
  id: string;
  orderNumber: string;
  checkoutGroupId?: string;
  buyerId: string;
  farmerId: string;
  status: string;
  subtotal: number;
  deliveryFee: number;
  platformFee: number;
  totalAmount: number;
  deliveryAddress: string;
  deliveryDistrict: string;
  notes?: string;
  statusTimeline: Array<{ status: string; timestamp: string; note?: string }>;
  createdAt: string;
  items: Array<{
    id: string;
    productId: string;
    productName: string;
    quantity: number;
    unit: string;
    unitPrice: number;
    totalPrice: number;
    batchCode?: string;
    product?: Product;
  }>;
  buyer?: BuyerProfile;
  farmer?: FarmerProfile;
  payment?: {
    id: string;
    amount: number;
    method: string;
    status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
    transactionId: string;
    paidAt?: string;
  };
  delivery?: {
    id: string;
    partnerName?: string;
    partnerPhone?: string;
    vehicleNumber?: string;
    currentLocation?: string;
    pickupAddress: string;
    deliveryAddress: string;
    estimatedDate?: string;
    deliveredAt?: string;
    status: string;
    proofOfDeliveryUrl?: string;
    issueReport?: string;
  };
  receivedConfirmed?: boolean;
  invoice?: {
    id: string;
    invoiceNumber: string;
    issuedAt: string;
    subtotal: number;
    deliveryFee: number;
    taxAmount: number;
    totalAmount: number;
    buyerName: string;
    buyerAddress: string;
    farmerName: string;
    farmerAddress: string;
    lineItems: Array<{ name: string; quantity: number; unit: string; unitPrice: number; totalPrice: number }>;
  };
}

export interface GroupBuyPool {
  id: string;
  productId: string;
  title: string;
  targetQty: number;
  currentQty: number;
  unitPrice: number;
  closesAt: string;
  status: string;
  product?: Product;
  participants?: Array<{ id: string; quantity: number; user: { fullName: string } }>;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export const TELANGANA_DISTRICTS = [
  'Hyderabad',
  'Rangareddy',
  'Medchal–Malkajgiri',
  'Sangareddy',
  'Vikarabad',
  'Nalgonda',
  'Mahabubnagar',
  'Nizamabad',
  'Warangal',
  'Karimnagar',
];
