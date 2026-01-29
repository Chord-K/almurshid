
import React from 'react';
import { 
  Utensils, Car, Home, Film, Zap, ShoppingBag, 
  MoreHorizontal, Landmark, HeartPulse, GraduationCap, 
  Smartphone, Wallet, Plane, Gavel, Coins
} from 'lucide-react';
import { Category } from './types';

export const CATEGORIES: Category[] = [
  { 
    id: 'housing', 
    nameEn: 'Housing & Utilities', 
    nameAr: 'السكن والمرافق', 
    icon: 'home', 
    color: 'bg-indigo-500',
    subcategories: [
      { id: 'rent', nameEn: 'Rent / Mortgage', nameAr: 'الإيجار / الرهن العقاري' },
      { id: 'electricity', nameEn: 'Electricity', nameAr: 'الكهرباء' },
      { id: 'water', nameEn: 'Water', nameAr: 'المياه' },
      { id: 'gas', nameEn: 'Gas', nameAr: 'الغاز' },
      { id: 'internet', nameEn: 'Internet / Wi-Fi', nameAr: 'الإنترنت / الواي فاي' },
      { id: 'maintenance', nameEn: 'Home maintenance', nameAr: 'صيانة المنزل' },
      { id: 'community_fees', nameEn: 'Condo / community fees', nameAr: 'رسوم المجتمع' }
    ]
  },
  { 
    id: 'food', 
    nameEn: 'Food & Dining', 
    nameAr: 'الطعام والمطاعم', 
    icon: 'utensils', 
    color: 'bg-orange-500',
    subcategories: [
      { id: 'groceries', nameEn: 'Groceries / Supermarket', nameAr: 'البقالة / السوبرماركت' },
      { id: 'restaurants', nameEn: 'Restaurants / Cafes', nameAr: 'المطاعم / المقاهي' },
      { id: 'fast_food', nameEn: 'Fast food', nameAr: 'الوجبات السريعة' },
      { id: 'snacks', nameEn: 'Coffee / Snacks', nameAr: 'القهوة / الوجبات الخفيفة' }
    ]
  },
  { 
    id: 'transport', 
    nameEn: 'Transportation', 
    nameAr: 'المواصلات', 
    icon: 'car', 
    color: 'bg-blue-500',
    subcategories: [
      { id: 'fuel', nameEn: 'Fuel / Gas', nameAr: 'الوقود' },
      { id: 'public_transport', nameEn: 'Public Transport', nameAr: 'النقل العام' },
      { id: 'ride_sharing', nameEn: 'Ride Sharing', nameAr: 'تطبيقات التوصيل' },
      { id: 'car_maintenance', nameEn: 'Car Maintenance', nameAr: 'صيانة السيارة' }
    ]
  },
  { 
    id: 'health', 
    nameEn: 'Health & Personal Care', 
    nameAr: 'الصحة والعناية الشخصية', 
    icon: 'heart-pulse', 
    color: 'bg-pink-500',
    subcategories: [
      { id: 'doctor', nameEn: 'Doctor / Clinic', nameAr: 'طبيب / عيادة' },
      { id: 'pharmacy', nameEn: 'Pharmacy / Medicine', nameAr: 'الصيدلية / الدواء' },
      { id: 'fitness', nameEn: 'Fitness / Gym', nameAr: 'الرياضة / الجيم' },
      { id: 'grooming', nameEn: 'Personal Care / Grooming', nameAr: 'العناية الشخصية' }
    ]
  },
  { 
    id: 'loans', 
    nameEn: 'Loans & Obligations', 
    nameAr: 'القروض والالتزامات المالية', 
    icon: 'landmark', 
    color: 'bg-red-500',
    subcategories: [
      { id: 'loan_payment', nameEn: 'Loan Repayment', nameAr: 'سداد القرض' },
      { id: 'credit_card', nameEn: 'Credit Card Payment', nameAr: 'مدفوعات بطاقة الائتمان' },
      { id: 'insurance', nameEn: 'Insurance Premiums', nameAr: 'أقساط التأمين' }
    ]
  },
  { 
    id: 'entertainment', 
    nameEn: 'Entertainment & Leisure', 
    nameAr: 'الترفيه والهوايات', 
    icon: 'film', 
    color: 'bg-purple-500',
    subcategories: [
      { id: 'cinema', nameEn: 'Cinema / Events', nameAr: 'سينما / فعاليات' },
      { id: 'gaming', nameEn: 'Gaming', nameAr: 'ألعاب' },
      { id: 'hobbies', nameEn: 'Hobbies', nameAr: 'هوايات' }
    ]
  },
  { 
    id: 'shopping', 
    nameEn: 'Shopping & Clothing', 
    nameAr: 'التسوق والملابس', 
    icon: 'shopping-bag', 
    color: 'bg-emerald-500',
    subcategories: [
      { id: 'clothing', nameEn: 'Clothing / Apparel', nameAr: 'الملابس' },
      { id: 'electronics', nameEn: 'Electronics', nameAr: 'الإلكترونيات' },
      { id: 'home_goods', nameEn: 'Home Goods', nameAr: 'أدوات منزلية' }
    ]
  },
  { 
    id: 'education', 
    nameEn: 'Education', 
    nameAr: 'التعليم', 
    icon: 'graduation-cap', 
    color: 'bg-sky-500',
    subcategories: [
      { id: 'tuition', nameEn: 'Tuition / Fees', nameAr: 'أقساط / رسوم دراسية' },
      { id: 'books', nameEn: 'Books / Supplies', nameAr: 'كتب / مستلزمات' },
      { id: 'courses', nameEn: 'Courses / Training', nameAr: 'دورات تدريبية' }
    ]
  },
  { 
    id: 'subscriptions', 
    nameEn: 'Subscriptions', 
    nameAr: 'الاشتراكات والخدمات أونلاين', 
    icon: 'smartphone', 
    color: 'bg-slate-700',
    subcategories: [
      { id: 'streaming', nameEn: 'Streaming Services', nameAr: 'خدمات البث' },
      { id: 'software', nameEn: 'Software / Apps', nameAr: 'برامج / تطبيقات' },
      { id: 'memberships', nameEn: 'Memberships', nameAr: 'عضويات' }
    ]
  },
  { 
    id: 'travel', 
    nameEn: 'Travel', 
    nameAr: 'السفر', 
    icon: 'plane', 
    color: 'bg-cyan-600',
    subcategories: [
      { id: 'flights', nameEn: 'Flights', nameAr: 'طيران' },
      { id: 'hotels', nameEn: 'Hotels / Lodging', nameAr: 'فنادق / سكن' },
      { id: 'sightseeing', nameEn: 'Sightseeing / Tours', nameAr: 'جولات سياحية' }
    ]
  },
  { 
    id: 'taxes', 
    nameEn: 'Taxes & Government', 
    nameAr: 'الضرائب والمدفوعات الحكومية', 
    icon: 'gavel', 
    color: 'bg-slate-500',
    subcategories: [
      { id: 'vat', nameEn: 'VAT / Sales Tax', nameAr: 'ضريبة القيمة المضافة' },
      { id: 'govt_fees', nameEn: 'Government Fees', nameAr: 'رسوم حكومية' },
      { id: 'fines', nameEn: 'Fines / Penalties', nameAr: 'غرامات' }
    ]
  },
  { 
    id: 'miscellaneous', 
    nameEn: 'Miscellaneous', 
    nameAr: 'مصاريف متنوعة', 
    icon: 'more-horizontal', 
    color: 'bg-slate-400',
    subcategories: [
      { id: 'other', nameEn: 'Other', nameAr: 'أخرى' },
      { id: 'gift', nameEn: 'Gifts', nameAr: 'هدايا' },
      { id: 'charity', nameEn: 'Charity / Donation', nameAr: 'صدقة / تبرع' }
    ]
  }
];

export const getIcon = (iconName: string, className?: string) => {
  switch (iconName) {
    case 'utensils': return <Utensils className={className} />;
    case 'car': return <Car className={className} />;
    case 'home': return <Home className={className} />;
    case 'film': return <Film className={className} />;
    case 'zap': return <Zap className={className} />;
    case 'shopping-bag': return <ShoppingBag className={className} />;
    case 'landmark': return <Landmark className={className} />;
    case 'heart-pulse': return <HeartPulse className={className} />;
    case 'graduation-cap': return <GraduationCap className={className} />;
    case 'smartphone': return <Smartphone className={className} />;
    case 'wallet': return <Wallet className={className} />;
    case 'plane': return <Plane className={className} />;
    case 'gavel': return <Gavel className={className} />;
    case 'coins': return <Coins className={className} />;
    default: return <MoreHorizontal className={className} />;
  }
};
