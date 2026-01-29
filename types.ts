
export type Currency = 'SAR' | 'AED' | 'OMR' | 'KWD' | 'BHD' | 'QAR';
export type Language = 'en' | 'ar';
export type Theme = 'light' | 'dark';
export type SubscriptionPlan = 'free' | 'premium';

export interface SubCategory {
  id: string;
  nameEn: string;
  nameAr: string;
}

export interface Category {
  id: string;
  nameEn: string;
  nameAr: string;
  icon: string;
  color: string;
  subcategories: SubCategory[];
}

export interface Transaction {
  id: string;
  amount: number;
  subtotal?: number;
  tax?: number;
  date: string;
  categoryId: string;
  subcategoryId?: string;
  merchant: string;
  note?: string;
  isRecurring?: boolean;
}

export interface Notification {
  id: string;
  type: 'insight' | 'alert' | 'summary' | 'overspending';
  titleEn: string;
  titleAr: string;
  messageEn: string;
  messageAr: string;
  date: string;
  isRead: boolean;
}

export interface UserProfile {
  name: string;
  email?: string;
  phone?: string;
  bio?: string;
  avatar?: string; // base64
  currency: Currency;
  language: Language;
  theme: Theme;
  plan?: SubscriptionPlan;
}
