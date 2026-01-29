import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Wallet, Plus, Bell, User, ChevronRight, 
  ArrowLeft, Camera, LogOut, Globe, 
  TrendingUp, Target, Receipt, CheckCircle2, BarChart2, Sparkles, RefreshCw, Clock, ArrowUpRight, ArrowDownRight, Edit3, X, ChevronDown, Check, Info, Phone, Mail, CameraIcon, PiggyBank, Briefcase, Landmark, MapPin, Loader2, Calendar, Plane, Gavel, Camera as CameraLucide, Save, Trash2, AlignLeft, ShieldCheck, CreditCard, Settings2, Star, Zap, ChevronUp, AlertCircle, Lightbulb, TrendingDown, Landmark as BankIcon
} from 'lucide-react';
import { CATEGORIES, getIcon } from './constants';
import { Transaction, UserProfile, Notification, Language, Currency, SubCategory, SubscriptionPlan } from './types';
import { translations } from './translations';
import { GoogleGenAI, Type } from "@google/genai";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, LineChart, Line, AreaChart, Area } from 'recharts';

// --- AI Services ---

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

const scanReceipt = async (base64Image: string): Promise<Partial<Transaction> | null> => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image,
            },
          },
          {
            text: `You are an expert at reading retail receipts. 
            Analyze the provided image (which may be in English, Arabic, or both).
            Extract these details with high accuracy:
            - merchant: Clean business name (remove branch numbers, addresses, or phone numbers found at the top).
            - total: The final total amount (handle comma/dot separators correctly).
            - subtotal: Amount before tax/VAT.
            - tax: VAT or tax amount (return 0 if not found).
            - date: Convert any date format found into ISO YYYY-MM-DD.
            - categoryId: Choose best fit from [housing, food, transport, health, loans, entertainment, shopping, education, subscriptions, travel, taxes, miscellaneous].
            
            Return strictly a raw JSON object only.`,
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            merchant: { type: Type.STRING },
            total: { type: Type.NUMBER },
            subtotal: { type: Type.NUMBER },
            tax: { type: Type.NUMBER },
            date: { type: Type.STRING },
            categoryId: { type: Type.STRING },
          },
          required: ["merchant", "total", "subtotal", "tax", "date", "categoryId"]
        }
      }
    });

    const data = JSON.parse(response.text || '{}');
    return {
      merchant: data.merchant,
      amount: data.total,
      subtotal: data.subtotal,
      tax: data.tax,
      date: data.date,
      categoryId: data.categoryId,
    };
  } catch (error) {
    console.error("Scanning error:", error);
    return null;
  }
};

const generateInsights = async (transactions: Transaction[], language: string) => {
  try {
    const ai = getAI();
    const sorted = [...transactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const historySummary = sorted.slice(0, 30).map(t => `${t.date} - ${t.merchant}: ${t.amount} (${t.categoryId})`).join('; ');
    
    const prompt = `Act as a senior financial advisor. Analyze these logs: ${historySummary}. 
    Provide 3 specific, constructive insights in ${language === 'ar' ? 'Arabic' : 'English'}.
    Include one "Narrative Summary" as a longer text block (4-6 sentences) explaining the overall trend.
    Format: JSON object with 'insights' (array of {title, message}) and 'narrative' (string).`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            insights: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  message: { type: Type.STRING }
                }
              }
            },
            narrative: { type: Type.STRING }
          },
          required: ["insights", "narrative"]
        }
      }
    });

    return JSON.parse(response.text || '{}');
  } catch (error) {
    console.error("Insight error:", error);
    return { insights: [], narrative: "" };
  }
};

// --- Utilities ---

const formatNumbers = (num: number | string, lang: Language): string => {
  const n = typeof num === 'number' ? num.toFixed(2) : num;
  if (lang !== 'ar') return n;
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return n.replace(/\d/g, (d) => arabicDigits[parseInt(d)]);
};

const GCC_CURRENCIES = [
  { code: 'SAR', nameEn: 'Saudi Arabia', nameAr: 'المملكة العربية السعودية', flag: '🇸🇦' },
  { code: 'AED', nameEn: 'United Arab Emirates', nameAr: 'الإمارات العربية المتحدة', flag: '🇦🇪' },
  { code: 'KWD', nameEn: 'Kuwait', nameAr: 'دولة الكويت', flag: '🇰🇼' },
  { code: 'QAR', nameEn: 'Qatar', nameAr: 'دولة قطر', flag: '🇶🇦' },
  { code: 'OMR', nameEn: 'Oman', nameAr: 'سلطنة عمان', flag: '🇴🇲' },
  { code: 'BHD', nameEn: 'Bahrain', nameAr: 'مملكة البحرين', flag: '🇧🇭' },
] as const;

type Period = 'day' | 'week' | 'month' | 'year';

const getHexColor = (bgClass: string) => {
  const map: Record<string, string> = {
    'bg-orange-500': '#f97316',
    'bg-indigo-500': '#6366f1',
    'bg-yellow-500': '#eab308',
    'bg-blue-500': '#3b82f6',
    'bg-red-500': '#ef4444',
    'bg-pink-500': '#ec4899',
    'bg-purple-500': '#a855f7',
    'bg-emerald-500': '#10b981',
    'bg-sky-500': '#0ea5e9',
    'bg-slate-700': '#334155',
    'bg-slate-400': '#94a3b8',
    'bg-cyan-600': '#0891b2',
    'bg-slate-500': '#64748b',
  };
  return map[bgClass] || '#6366f1';
};

// --- Components ---

const TabButton = ({ active, icon: Icon, label, onClick }: any) => (
  <button
    onClick={onClick}
    className={`flex flex-col items-center justify-center py-2 px-1 flex-1 transition-all duration-300 ${active ? 'text-indigo-600 scale-110' : 'text-slate-400 hover:text-slate-600'}`}
  >
    <Icon size={20} />
    <span className="text-[10px] mt-1.5 font-black uppercase tracking-wider">{label}</span>
  </button>
);

const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = "" }) => (
  <div className={`glass-card rounded-[2rem] p-6 transition-all duration-300 ${className}`}>
    {children}
  </div>
);

const SectionHeader: React.FC<{ title: string; icon?: React.ReactNode }> = ({ title, icon }) => (
  <div className="flex items-center gap-3 mb-5">
    <div className="w-1.5 h-5 bg-indigo-600/40 rounded-full"></div>
    {icon}
    <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">{title}</h3>
  </div>
);

const App: React.FC = () => {
  const [appState, setAppState] = useState<'welcome' | 'currency' | 'auth' | 'main'>('welcome');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [activeTab, setActiveTab] = useState<'summary' | 'analytics' | 'add' | 'notifications' | 'profile'>('summary');
  const [selectedPeriod, setSelectedPeriod] = useState<Period>('month');
  
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [profile, setProfile] = useState<UserProfile>({
    name: 'Ahmad Abdullah',
    email: 'ahmad.a@murshid.ai',
    phone: '+966 50 123 4567',
    bio: 'Financial Enthusiast & Tech Explorer',
    currency: 'SAR',
    language: 'en',
    theme: 'light',
    plan: 'free'
  });
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [isRefreshingInsights, setIsRefreshingInsights] = useState(false);
  const [aiNarrative, setAiNarrative] = useState<string>("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  const t = translations[profile.language];
  const isRTL = profile.language === 'ar';

  useEffect(() => {
    const saved = localStorage.getItem('wealthsense_v5');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.profile) setProfile(parsed.profile);
      if (parsed.isAuthenticated) {
        setIsAuthenticated(true);
        setAppState('main');
      }
      setTransactions(parsed.transactions || []);
      setNotifications(parsed.notifications || []);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('wealthsense_v5', JSON.stringify({ 
      transactions, profile, isAuthenticated, notifications 
    }));
  }, [transactions, profile, isAuthenticated, notifications]);

  const filteredTransactions = useMemo(() => {
    const now = new Date();
    return transactions.filter(tx => {
      const txDate = new Date(tx.date);
      if (selectedPeriod === 'day') return txDate.toDateString() === now.toDateString();
      if (selectedPeriod === 'week') {
        const weekAgo = new Date();
        weekAgo.setDate(now.getDate() - 7);
        return txDate >= weekAgo;
      }
      if (selectedPeriod === 'month') return txDate.getMonth() === now.getMonth() && txDate.getFullYear() === now.getFullYear();
      if (selectedPeriod === 'year') return txDate.getFullYear() === now.getFullYear();
      return true;
    });
  }, [transactions, selectedPeriod]);

  const previousPeriodTransactions = useMemo(() => {
    const now = new Date();
    return transactions.filter(tx => {
      const txDate = new Date(tx.date);
      if (selectedPeriod === 'month') {
        const lastMonth = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
        const lastYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
        return txDate.getMonth() === lastMonth && txDate.getFullYear() === lastYear;
      }
      return false;
    });
  }, [transactions, selectedPeriod]);

  const periodTotal = useMemo(() => filteredTransactions.reduce((sum, tx) => sum + tx.amount, 0), [filteredTransactions]);
  const prevPeriodTotal = useMemo(() => previousPeriodTransactions.reduce((sum, tx) => sum + tx.amount, 0), [previousPeriodTransactions]);
  const periodTax = useMemo(() => filteredTransactions.reduce((sum, tx) => sum + (tx.tax || 0), 0), [filteredTransactions]);

  const categoryStats = useMemo(() => {
    return CATEGORIES.map(cat => {
      const spent = filteredTransactions
        .filter(tx => tx.categoryId === cat.id)
        .reduce((sum, tx) => sum + tx.amount, 0);
      return {
        ...cat,
        name: isRTL ? cat.nameAr : cat.nameEn,
        spent,
        percent: periodTotal > 0 ? (spent / periodTotal) * 100 : 0
      };
    }).sort((a, b) => b.spent - a.spent);
  }, [filteredTransactions, periodTotal, isRTL]);

  const chartData = useMemo(() => {
    return categoryStats
      .filter(cat => cat.spent > 0)
      .map(cat => ({
        name: cat.name,
        value: cat.spent,
        rawColor: cat.color
      }));
  }, [categoryStats]);

  const trendData = useMemo(() => {
    const groups: Record<string, number> = {};
    filteredTransactions.forEach(tx => {
      const d = tx.date.split('-').slice(1).join('/'); // MM/DD
      groups[d] = (groups[d] || 0) + tx.amount;
    });
    return Object.entries(groups).map(([name, value]) => ({ name, value })).sort((a, b) => a.name.localeCompare(b.name));
  }, [filteredTransactions]);

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    setIsAuthenticated(true);
    setAppState('main');
  };

  const toggleCategory = (id: string) => {
    const next = new Set(expandedCategories);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpandedCategories(next);
  };

  const detectLocationAndCurrency = useCallback(async () => {
    setIsDetectingLocation(true);
    if (!navigator.geolocation) {
      setIsDetectingLocation(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const ai = getAI();
          const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: `User coords: Lat ${latitude}, Lng ${longitude}. Return GCC currency code (SAR, AED, KWD, QAR, OMR, BHD) or default SAR.`,
          });
          const detectedCurrency = response.text.trim().toUpperCase() as Currency;
          if (GCC_CURRENCIES.some(c => c.code === detectedCurrency)) {
            setProfile(p => ({ ...p, currency: detectedCurrency }));
          }
        } catch (error) {
          console.error(error);
        } finally {
          setIsDetectingLocation(false);
        }
      },
      () => setIsDetectingLocation(false),
      { timeout: 10000 }
    );
  }, []);

  const fetchAIInsights = useCallback(async (currentTxs = transactions) => {
    if (currentTxs.length === 0) return;
    setIsRefreshingInsights(true);
    try {
      const data = await generateInsights(currentTxs, profile.language);
      if (data.insights) {
        const newNotifs: Notification[] = data.insights.map((insight: any, idx: number) => ({
          id: `ai-${Date.now()}-${idx}`,
          type: 'insight',
          titleEn: insight.title,
          titleAr: insight.title,
          messageEn: insight.message,
          messageAr: insight.message,
          date: new Date().toISOString(),
          isRead: false
        }));
        setNotifications(prev => [...newNotifs, ...prev]);
      }
      if (data.narrative) setAiNarrative(data.narrative);
    } catch (e) {
      console.error(e);
    } finally {
      setIsRefreshingInsights(false);
    }
  }, [transactions, profile.language]);

  const handleAddTransaction = (tx: Omit<Transaction, 'id'>) => {
    const newTx = { ...tx, id: Date.now().toString() };
    const updatedTransactions = [newTx, ...transactions];
    setTransactions(updatedTransactions);
    setActiveTab('summary');
    setTimeout(() => fetchAIInsights(updatedTransactions), 1000);
  };

  const WelcomeView = () => (
    <div className="min-h-screen bg-transparent flex flex-col items-center p-8 justify-between relative overflow-hidden">
      <div className="flex-1 flex flex-col items-center justify-center text-center max-w-sm">
        <div className="w-24 h-24 bg-indigo-600 rounded-[2.5rem] flex items-center justify-center text-white mb-12 shadow-2xl shadow-indigo-100 animate-in zoom-in-50 duration-700">
          <Wallet size={48} />
        </div>
        <h1 className="mb-8 tracking-tight flex flex-col items-center">
          <span className="text-6xl font-black text-slate-900 font-Cairo mb-3 leading-none">المرشد</span>
          <span className="text-2xl font-bold text-slate-400 uppercase tracking-[0.25em]">Al Murshid</span>
        </h1>
        <div className="space-y-5 px-6">
          <p className="text-2xl font-black text-slate-800 font-Cairo leading-snug">تحكم في أموالك بتتبع ذكي للمصاريف</p>
          <p className="text-base text-slate-400 font-bold leading-relaxed opacity-80">Take control of your finances with smart, manual expense tracking.</p>
        </div>
      </div>
      <div className="w-full max-w-sm space-y-4 pb-12 z-10">
        <button 
          onClick={() => { setProfile(p => ({...p, language: 'ar'})); setAppState('currency'); detectLocationAndCurrency(); }} 
          className="group w-full py-5 bg-slate-900 text-white rounded-3xl font-black shadow-2xl hover:bg-slate-800 active:scale-95 transition-all flex items-center justify-center gap-3 text-xl font-Cairo" 
          dir="rtl"
        >
          ابدأ بالعربية <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
        </button>
        <button 
          onClick={() => { setProfile(p => ({...p, language: 'en'})); setAppState('currency'); detectLocationAndCurrency(); }} 
          className="group w-full py-5 bg-white border-2 border-slate-100 text-indigo-700 rounded-3xl font-black hover:bg-indigo-50 active:scale-95 transition-all flex items-center justify-center gap-3 text-lg"
        >
          Start in English <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
    </div>
  );

  const CurrencyView = () => (
    <div className="min-h-screen bg-transparent flex flex-col p-8 justify-between" dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="max-w-sm mx-auto w-full">
        <button onClick={() => setAppState('welcome')} className="p-3 -ml-3 text-slate-400 mb-12 hover:text-indigo-600 transition-colors"><ArrowLeft size={28} className={isRTL ? 'rotate-180' : ''}/></button>
        <h2 className="text-4xl font-black text-slate-900 mb-3 tracking-tight">{t.currency.title}</h2>
        <p className="text-slate-400 font-bold text-sm opacity-80">{t.currency.subtitle}</p>
        <div className="space-y-8 mt-12">
          <div className="relative">
            <select value={profile.currency} onChange={e => setProfile(p => ({...p, currency: e.target.value as Currency}))} className="w-full h-20 bg-white/70 backdrop-blur-md border-2 border-white/50 rounded-3xl px-8 text-2xl font-black appearance-none shadow-xl outline-none transition-all focus:border-indigo-300">
              {GCC_CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.flag} {c.code}</option>)}
            </select>
            <ChevronDown className={`absolute ${isRTL ? 'left-8' : 'right-8'} top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none`} size={24} />
          </div>
        </div>
      </div>
      <div className="pb-12 flex justify-center w-full">
        <button onClick={() => setAppState('auth')} className="w-full max-w-sm py-5 bg-indigo-600 text-white rounded-[2rem] font-black text-xl shadow-2xl hover:bg-indigo-700 active:scale-95 transition-all shadow-indigo-100">Continue</button>
      </div>
    </div>
  );

  const AuthView = () => {
    const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan>('free');

    const PLANS = [
      { id: 'free', icon: Zap, price: '$0', color: 'bg-slate-100', text: 'text-slate-400', features: t.auth.freeFeatures },
      { id: 'premium', icon: Star, price: '$2.99', color: 'bg-indigo-600', text: 'text-white', recommended: true, features: t.auth.premiumFeatures }
    ];

    return (
      <div className="min-h-screen bg-transparent p-6 flex flex-col overflow-y-auto pb-12" dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="mt-10 flex-1 flex flex-col items-center max-w-sm mx-auto w-full">
          <h2 className="text-4xl font-black text-slate-900 text-center mb-10 tracking-tight">{authMode === 'login' ? t.auth.welcomeBack : t.auth.createAccount}</h2>
          
          <form onSubmit={handleAuth} className="w-full space-y-5">
            <div className="space-y-4">
              {authMode === 'signup' && <input type="text" placeholder={t.auth.name} className="w-full p-6 bg-white/80 border-2 border-white/50 rounded-[2rem] outline-none shadow-sm focus:border-indigo-300 transition-all font-bold placeholder:text-slate-300" required />}
              <input type="email" placeholder={t.auth.email} className="w-full p-6 bg-white/80 border-2 border-white/50 rounded-[2rem] outline-none shadow-sm focus:border-indigo-300 transition-all font-bold placeholder:text-slate-300" required />
              <input type="password" placeholder={t.auth.password} className="w-full p-6 bg-white/80 border-2 border-white/50 rounded-[2rem] outline-none shadow-sm focus:border-indigo-300 transition-all font-bold placeholder:text-slate-300" required />
            </div>

            {authMode === 'signup' && (
              <div className="pt-10 space-y-8">
                <h3 className="text-2xl font-black text-slate-800 text-center tracking-tight">{t.auth.choosePlan}</h3>
                <div className="grid grid-cols-1 gap-6">
                  {PLANS.map((plan) => (
                    <div 
                      key={plan.id}
                      onClick={() => setSelectedPlan(plan.id as SubscriptionPlan)}
                      className={`p-8 rounded-[2.5rem] border-2 cursor-pointer transition-all relative overflow-hidden flex flex-col ${selectedPlan === plan.id ? 'border-indigo-500 bg-white shadow-2xl scale-[1.03]' : 'bg-white/60 border-white/80 hover:border-slate-200'}`}
                    >
                      {plan.recommended && (
                        <div className={`absolute top-0 ${isRTL ? 'left-0' : 'right-0'} p-4`}>
                          <div className="bg-indigo-600 text-white text-[9px] font-black uppercase tracking-[0.2em] px-4 py-1.5 rounded-full shadow-lg">
                            {t.auth.recommended}
                          </div>
                        </div>
                      )}
                      
                      <div className="flex justify-between items-start mb-6">
                        <div className={`w-14 h-14 rounded-2xl ${plan.color} ${plan.text} flex items-center justify-center shadow-xl`}>
                          <plan.icon size={28} />
                        </div>
                        {selectedPlan === plan.id && <div className="p-1 bg-indigo-50 rounded-full"><CheckCircle2 className="text-indigo-600" size={28} /></div>}
                      </div>

                      <div className="mb-8">
                        <h4 className="font-black text-2xl text-slate-900 tracking-tight">{plan.id === 'free' ? t.auth.freePlan : t.auth.premiumPlan}</h4>
                        <p className="text-slate-400 text-sm font-black mt-1 uppercase tracking-widest opacity-60">{plan.price} / {t.periods.month}</p>
                      </div>

                      <ul className="space-y-4">
                        {plan.features.map((feature: string, idx: number) => (
                          <li key={idx} className="flex items-start gap-4 text-[13px] font-bold text-slate-600 leading-tight">
                            <div className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mt-0.5">
                              <Check size={12} strokeWidth={4} />
                            </div>
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            <button type="submit" className="w-full py-6 mt-8 bg-indigo-600 text-white rounded-[2rem] font-black shadow-2xl hover:bg-indigo-700 active:scale-95 transition-all shadow-indigo-100 text-xl tracking-tight">
              {authMode === 'login' ? t.auth.login : t.auth.signup}
            </button>
          </form>

          <button onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')} className="mt-10 mb-12 font-black text-indigo-600 uppercase tracking-widest text-xs hover:underline decoration-2 underline-offset-8 transition-all">
            {authMode === 'login' ? t.auth.signup : t.auth.login}
          </button>
        </div>
      </div>
    );
  };

  const SummaryView = () => {
    // Simulated budget data
    const monthlyBudget = 5000;
    const spentPercent = Math.min((periodTotal / monthlyBudget) * 100, 100);
    const budgetColor = spentPercent > 90 ? 'text-rose-500' : spentPercent > 70 ? 'text-amber-500' : 'text-emerald-500';
    
    // Savings Goal data
    const savingsGoal = 25000;
    const currentSavings = 18450;
    const savingsPercent = (currentSavings / savingsGoal) * 100;

    return (
      <div className="space-y-8 pb-32 animate-in fade-in duration-700" dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="flex justify-between items-end px-1">
          <div className="flex flex-col">
            <h1 className="text-4xl font-black text-slate-900 tracking-tight leading-none">{t.summary.title}</h1>
            <p className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.2em] mt-3 opacity-80">{isRTL ? 'تحكم مالي ذكي' : 'Smart Financial Control'}</p>
          </div>
          <div className="bg-white/40 backdrop-blur-md p-1 rounded-2xl flex gap-1 shadow-sm border border-white/50">
            {(['day', 'week', 'month', 'year'] as Period[]).map(p => (
              <button key={p} onClick={() => setSelectedPeriod(p)} className={`px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all ${selectedPeriod === p ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400'}`}>{t.periods[p]}</button>
            ))}
          </div>
        </div>

        <Card className="bg-gradient-to-br from-indigo-600 to-indigo-900 text-white border-none shadow-2xl relative overflow-hidden group p-8">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32 blur-3xl group-hover:scale-110 transition-transform"></div>
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-indigo-400/20 rounded-full -ml-24 -mb-24 blur-3xl group-hover:scale-110 transition-transform"></div>
          
          <div className="relative z-10">
            <div className="flex justify-between items-start mb-6">
              <div className="flex-1">
                <p className="text-indigo-100 text-[11px] font-black uppercase tracking-[0.2em] opacity-80">
                  {t.summary.totalSpent}
                </p>
                <h2 className="text-5xl font-black flex items-baseline gap-3 leading-none mt-4 drop-shadow-lg">
                  {formatNumbers(periodTotal, profile.language)} 
                  <span className="text-xl opacity-60 font-black tracking-tight">{profile.currency}</span>
                </h2>
              </div>
              <div className="p-5 bg-white/10 rounded-[2.5rem] border border-white/20 backdrop-blur-md shadow-2xl transition-all group-hover:rotate-12 group-hover:scale-110">
                <TrendingUp size={32} strokeWidth={2.5} />
              </div>
            </div>

            {/* Sparkline Graphic */}
            <div className="h-20 w-full mb-8 mt-6 opacity-60 group-hover:opacity-100 transition-opacity">
               <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData}>
                    <defs>
                      <linearGradient id="indigoGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#fff" stopOpacity={0.5}/>
                        <stop offset="95%" stopColor="#fff" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <Area 
                      type="monotone" 
                      dataKey="value" 
                      stroke="#fff" 
                      strokeWidth={3} 
                      fillOpacity={1} 
                      fill="url(#indigoGradient)" 
                    />
                  </AreaChart>
               </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-8">
              <div className="p-4 bg-white/10 rounded-[1.5rem] border border-white/10 backdrop-blur-md">
                <p className="text-indigo-200 text-[10px] font-black uppercase tracking-[0.15em] opacity-80">{t.summary.topCategory}</p>
                <p className="text-[13px] font-black mt-2 line-clamp-1 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-orange-400"></span>
                  {categoryStats[0]?.spent > 0 ? categoryStats[0].name : '-'}
                </p>
              </div>
              <div className="p-4 bg-white/10 rounded-[1.5rem] border border-white/10 backdrop-blur-md">
                <p className="text-indigo-200 text-[10px] font-black uppercase tracking-[0.15em] opacity-80">{t.summary.taxTotal}</p>
                <p className="text-[13px] font-black text-rose-200 mt-2 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-rose-400"></span>
                  {formatNumbers(periodTax, profile.language)}
                </p>
              </div>
            </div>
          </div>
        </Card>

        {/* Dynamic Financial Awareness Widgets */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Circular Budget Progress Widget */}
          <Card className="flex items-center gap-7 shadow-indigo-50/20 border-white/40 p-7">
             <div className="relative w-24 h-24 flex-shrink-0">
                <svg className="w-24 h-24 -rotate-90">
                  <circle cx="48" cy="48" r="42" stroke="currentColor" strokeWidth="10" fill="transparent" className="text-slate-100" />
                  <circle cx="48" cy="48" r="42" stroke="currentColor" strokeWidth="10" fill="transparent" strokeDasharray={2 * Math.PI * 42} strokeDashoffset={2 * Math.PI * 42 * (1 - spentPercent / 100)} className={`${budgetColor} transition-all duration-1000 ease-out`} strokeLinecap="round" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className={`text-[15px] font-black ${budgetColor}`}>{Math.round(spentPercent)}%</span>
                </div>
             </div>
             <div className="flex-1 flex flex-col justify-center">
                <h4 className="text-[15px] font-black text-slate-800 tracking-tight leading-none">{isRTL ? 'ميزانية الشهر' : 'Monthly Budget'}</h4>
                <p className="text-[11px] font-black text-slate-400 mt-3 uppercase tracking-wider leading-none">
                  {isRTL ? 'المتبقي: ' : 'Left: '}
                  <span className={`${budgetColor}`}>{formatNumbers(Math.max(0, monthlyBudget - periodTotal), profile.language)} {profile.currency}</span>
                </p>
                <div className="mt-4 w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                   <div className={`h-full ${budgetColor} bg-current opacity-20`} style={{ width: '100%' }}></div>
                </div>
             </div>
          </Card>

          {/* Savings Milestone Widget */}
          <Card className="flex items-center gap-7 shadow-emerald-50/20 border-emerald-50/40 relative overflow-hidden group p-7">
             <div className="absolute -top-6 -right-6 w-20 h-20 bg-emerald-50/50 blur-2xl rounded-full group-hover:scale-150 transition-transform"></div>
             <div className="w-20 h-20 rounded-[2rem] bg-emerald-50 flex items-center justify-center text-emerald-600 flex-shrink-0 shadow-inner border border-emerald-100/50 transition-all group-hover:rotate-6">
                <PiggyBank size={40} strokeWidth={2} />
             </div>
             <div className="flex-1 flex flex-col justify-center">
                <div className="flex justify-between items-center">
                   <h4 className="text-[15px] font-black text-slate-800 tracking-tight leading-none">{isRTL ? 'هدف الادخار' : 'Savings Goal'}</h4>
                   <span className="text-[11px] font-black text-emerald-600 uppercase tracking-widest">{Math.round(savingsPercent)}%</span>
                </div>
                <div className="mt-4 w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                   <div className="h-full bg-emerald-500 rounded-full transition-all duration-1000 shadow-[0_0_10px_rgba(16,185,129,0.3)]" style={{ width: `${savingsPercent}%` }}></div>
                </div>
                <p className="text-[11px] font-black text-slate-400 mt-4 leading-none opacity-80">
                   {isRTL ? 'تم ادخار ' : 'Saved '}
                   <span className="text-emerald-600">{formatNumbers(currentSavings, profile.language)}</span>
                   {isRTL ? ' من أصل ' : ' of '}
                   {formatNumbers(savingsGoal, profile.language)}
                </p>
             </div>
          </Card>
        </div>

        <div className="space-y-6 pt-4">
          <div className="flex justify-between items-center px-1">
             <h3 className="text-xl font-black flex items-center gap-3 tracking-tight"><Clock size={24} className="text-indigo-600" strokeWidth={2.5} /> {t.summary.recentLogs}</h3>
             <button className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.2em] hover:text-indigo-700 transition-colors">{isRTL ? 'عرض الكل' : 'View All'}</button>
          </div>
          
          {filteredTransactions.length === 0 ? (
            <Card className="py-16 flex flex-col items-center justify-center text-center space-y-4 opacity-60">
              <div className="w-20 h-20 rounded-full bg-slate-50 flex items-center justify-center text-slate-200 shadow-inner">
                 <Receipt size={40} />
              </div>
              <p className="font-black text-slate-400 text-sm tracking-tight">{isRTL ? 'لا توجد مصاريف حالياً' : 'No expenses logged yet'}</p>
            </Card>
          ) : (
            <div className="space-y-4">
              {filteredTransactions.slice(0, 5).map(tx => {
                const cat = CATEGORIES.find(c => c.id === tx.categoryId);
                const subcat = cat?.subcategories.find(s => s.id === tx.subcategoryId);
                return (
                  <Card key={tx.id} className="p-5 flex justify-between items-center group shadow-indigo-50/20 border-white/60 hover:bg-white transition-all hover:scale-[1.01] hover:shadow-xl">
                    <div className="flex items-center gap-5">
                      <div className={`${cat?.color || 'bg-slate-400'} w-16 h-16 rounded-[1.75rem] flex items-center justify-center text-white transition-all group-hover:scale-110 shadow-lg relative overflow-hidden`}>
                        <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                        {getIcon(cat?.icon || 'more-horizontal', "w-8 h-8 relative z-10")}
                      </div>
                      <div>
                        <p className="font-black text-slate-800 text-[15px] group-hover:text-indigo-600 transition-colors tracking-tight leading-snug">{tx.merchant === (isRTL ? 'مصروف يدوياً' : 'Manual Expense') ? (isRTL ? subcat?.nameAr : subcat?.nameEn) : tx.merchant}</p>
                        <div className="flex items-center gap-3 mt-2">
                           <span className="text-[10px] font-black text-slate-400 flex items-center gap-1.5 uppercase tracking-widest opacity-80">
                              <Calendar size={11} className="opacity-50" strokeWidth={2.5} /> {formatNumbers(tx.date, profile.language)}
                           </span>
                           <span className="w-1 h-1 bg-slate-200 rounded-full"></span>
                           <span className="text-[10px] font-black text-indigo-500/80 uppercase tracking-widest">
                              {isRTL ? cat?.nameAr : cat?.nameEn}
                           </span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-black text-slate-900 text-xl leading-none tracking-tighter">-{formatNumbers(tx.amount, profile.language)}</p>
                      <p className="text-[10px] font-black text-slate-300 mt-2 uppercase tracking-widest">{profile.currency}</p>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  };

  const AnalyticsView = () => {
    const trendDiff = periodTotal - prevPeriodTotal;
    const isHigher = trendDiff > 0;
    const diffPercent = prevPeriodTotal > 0 ? (Math.abs(trendDiff) / prevPeriodTotal) * 100 : 0;

    return (
      <div className="space-y-10 pb-32 overflow-y-auto no-scrollbar animate-in fade-in duration-700" dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="flex justify-between items-end px-1">
          <h1 className="text-4xl font-black text-slate-900 tracking-tight leading-none">{t.analytics.title}</h1>
          <div className="bg-white/40 backdrop-blur-md p-1 rounded-2xl flex gap-1 shadow-sm border border-white/50">
            {(['week', 'month', 'year'] as Period[]).map(p => (
              <button key={p} onClick={() => setSelectedPeriod(p)} className={`px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all ${selectedPeriod === p ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400'}`}>{t.periods[p]}</button>
            ))}
          </div>
        </div>

        {transactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center space-y-5">
             <div className="w-24 h-24 bg-white/60 shadow-inner rounded-[2rem] flex items-center justify-center text-slate-200 backdrop-blur-md border-2 border-white/50"><BarChart2 size={48} /></div>
             <p className="text-slate-400 font-black text-sm max-w-[220px] uppercase tracking-widest leading-relaxed opacity-60">{t.analytics.noData}</p>
          </div>
        ) : (
          <>
            <section>
              <SectionHeader title={t.analytics.executiveSummary} icon={<AlignLeft size={16} className="text-indigo-600" strokeWidth={2.5} />} />
              <Card className="bg-indigo-50/20 border-indigo-100/30 space-y-6 shadow-indigo-50/30 p-8">
                <div className="flex items-start gap-6">
                  <div className={`mt-1 p-3.5 rounded-[1.25rem] shadow-lg ${isHigher ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600'} transition-transform hover:scale-110`}>
                    {isHigher ? <ArrowUpRight size={22} strokeWidth={3} /> : <ArrowDownRight size={22} strokeWidth={3} />}
                  </div>
                  <div className="flex-1">
                    <p className="text-[15px] font-black text-slate-800 tracking-tight">
                      {t.analytics.totalSpentThisPeriod}: <span className="text-indigo-600">{formatNumbers(periodTotal, profile.language)} {profile.currency}</span>
                    </p>
                    {prevPeriodTotal > 0 && (
                      <p className="text-[11px] font-black text-slate-400 mt-2 uppercase tracking-widest opacity-80">
                        {formatNumbers(diffPercent.toFixed(0), profile.language)}% {isHigher ? t.analytics.higherThanLast : t.analytics.lowerThanLast}
                      </p>
                    )}
                  </div>
                </div>

                {categoryStats[0]?.spent > 0 && (
                  <div className="flex items-start gap-6">
                    <div className="mt-1 p-3.5 rounded-[1.25rem] bg-indigo-100 text-indigo-600 shadow-lg transition-transform hover:scale-110">
                      <Zap size={22} strokeWidth={3} />
                    </div>
                    <div className="flex-1">
                      <p className="text-[15px] font-black text-slate-800 tracking-tight">
                        {t.analytics.mainDriver}: <span className="text-indigo-600">{categoryStats[0].name}</span>
                      </p>
                      <p className="text-[11px] font-black text-slate-400 mt-2 uppercase tracking-widest opacity-80">
                        {formatNumbers(categoryStats[0].percent.toFixed(0), profile.language)}% {t.analytics.taxOfTotal}
                      </p>
                    </div>
                  </div>
                )}
              </Card>
            </section>

            <section>
              <SectionHeader title={t.analytics.visualOverview} icon={<BarChart2 size={16} className="text-indigo-600" strokeWidth={2.5} />} />
              <div className="grid grid-cols-1 gap-6">
                <Card className="h-80 shadow-indigo-50/20 p-8">
                  <p className="text-[10px] font-black text-slate-400 uppercase mb-6 tracking-[0.25em] opacity-60">Category Distribution</p>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie 
                        data={chartData} 
                        cx="50%" cy="50%" 
                        innerRadius={65} 
                        outerRadius={90} 
                        paddingAngle={6}
                        dataKey="value"
                      >
                        {chartData.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={getHexColor(entry.rawColor)} stroke="none" />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ borderRadius: '1.5rem', border: 'none', boxShadow: '0 20px 40px -10px rgba(0,0,0,0.1)', backdropFilter: 'blur(12px)', background: 'rgba(255,255,255,0.9)' }}
                        itemStyle={{ fontWeight: '900', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </Card>

                <Card className="h-80 shadow-indigo-50/20 p-8">
                  <p className="text-[10px] font-black text-slate-400 uppercase mb-6 tracking-[0.25em] opacity-60">Spending Trend</p>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trendData}>
                      <defs>
                        <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25}/>
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="name" hide />
                      <Tooltip contentStyle={{ borderRadius: '1.5rem', border: 'none', background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(12px)', boxShadow: '0 20px 40px -10px rgba(0,0,0,0.05)' }} />
                      <Area type="monotone" dataKey="value" stroke="#6366f1" strokeWidth={4} fillOpacity={1} fill="url(#colorValue)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </Card>
              </div>
            </section>

            <section>
              <SectionHeader title={t.analytics.categoryAnalysis} icon={<Target size={16} className="text-indigo-600" strokeWidth={2.5} />} />
              <div className="space-y-4">
                {categoryStats.filter(s => s.spent > 0).map(cat => (
                  <div key={cat.id} className="overflow-hidden">
                    <button 
                      onClick={() => toggleCategory(cat.id)}
                      className="w-full flex items-center justify-between p-6 bg-white/50 backdrop-blur-md rounded-[2rem] border border-white/60 shadow-sm transition-all hover:bg-white hover:shadow-xl group"
                    >
                      <div className="flex items-center gap-5">
                        <div className={`w-12 h-12 rounded-[1.25rem] ${cat.color} flex items-center justify-center text-white shadow-xl transition-transform group-hover:scale-110`}>{getIcon(cat.icon, "w-6 h-6")}</div>
                        <div className="text-left">
                          <p className={`font-black text-[15px] text-slate-800 tracking-tight ${isRTL ? 'text-right' : 'text-left'}`}>{cat.name}</p>
                          <p className={`text-[10px] font-black text-slate-400 mt-1 uppercase tracking-widest ${isRTL ? 'text-right' : 'text-left'} opacity-80`}>{formatNumbers(cat.percent.toFixed(0), profile.language)}% of total</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-5">
                        <p className="font-black text-slate-900 text-lg tracking-tighter">{formatNumbers(cat.spent.toFixed(2), profile.language)}</p>
                        <div className="p-1 bg-slate-50 rounded-full">{expandedCategories.has(cat.id) ? <ChevronUp size={18} className="text-slate-300" strokeWidth={3} /> : <ChevronDown size={18} className="text-slate-300" strokeWidth={3} />}</div>
                      </div>
                    </button>
                    {expandedCategories.has(cat.id) && (
                      <div className="px-7 py-6 bg-white/30 backdrop-blur-sm rounded-b-[2.5rem] -mt-8 pt-12 border-x border-b border-indigo-50/40 space-y-4 animate-in slide-in-from-top-4 duration-400">
                        {cat.subcategories.map(sub => {
                           const subSpent = filteredTransactions
                             .filter(tx => tx.categoryId === cat.id && tx.subcategoryId === sub.id)
                             .reduce((sum, tx) => sum + tx.amount, 0);
                           if (subSpent === 0) return null;
                           return (
                             <div key={sub.id} className="flex justify-between items-center text-[12px] font-black uppercase tracking-wider text-slate-500 px-3 py-2 bg-white/20 rounded-xl">
                               <p>{isRTL ? sub.nameAr : sub.nameEn}</p>
                               <p className="text-slate-800">{formatNumbers(subSpent.toFixed(2), profile.language)}</p>
                             </div>
                           );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            <section>
               <SectionHeader title={t.analytics.taxAnalysis} icon={<Gavel size={16} className="text-indigo-600" strokeWidth={2.5} />} />
               <Card className="bg-rose-50/30 border-rose-100/30 relative overflow-hidden shadow-rose-50/20 p-8">
                 <div className="absolute top-0 right-0 w-32 h-32 bg-rose-200/10 blur-3xl rounded-full -mr-16 -mt-16"></div>
                 <div className="flex justify-between items-center relative z-10">
                   <div>
                     <p className="text-[10px] font-black text-rose-400 uppercase tracking-[0.2em] mb-2 opacity-80">{t.analytics.taxPaid}</p>
                     <p className="text-3xl font-black text-rose-700 leading-none tracking-tight">{formatNumbers(periodTax, profile.language)} <span className="text-base opacity-50 uppercase tracking-widest">{profile.currency}</span></p>
                   </div>
                   <div className="w-16 h-16 rounded-[1.75rem] bg-white shadow-xl flex items-center justify-center text-rose-500 border border-rose-100/50 transition-transform hover:rotate-12"><Receipt size={32} strokeWidth={2.5} /></div>
                 </div>
                 <div className="mt-8 pt-6 border-t border-rose-100/60 relative z-10">
                    <p className="text-[11px] font-black text-rose-400 uppercase tracking-widest opacity-90">
                      ≈ {formatNumbers(((periodTax/periodTotal)*100).toFixed(1), profile.language)}% {t.analytics.taxOfTotal}
                    </p>
                 </div>
               </Card>
            </section>

            <section>
              <SectionHeader title={t.analytics.aiNarrative} icon={<Sparkles size={16} className="text-indigo-600" strokeWidth={2.5} />} />
              <Card className="bg-gradient-to-br from-indigo-50/40 to-white/40 border-indigo-100/40 shadow-indigo-50/40 relative overflow-hidden backdrop-blur-md p-8">
                <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none transition-all group-hover:scale-125"><Sparkles size={100} className="text-indigo-600" /></div>
                {isRefreshingInsights ? (
                  <div className="flex flex-col items-center py-8 gap-5">
                    <RefreshCw className="animate-spin text-indigo-400" size={32} />
                    <p className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">{t.notifications.analyzing}</p>
                  </div>
                ) : (
                  <>
                    <p className="text-sm font-bold leading-relaxed text-slate-600 relative z-10 antialiased px-1 opacity-90">
                      {aiNarrative || t.notifications.noNew}
                    </p>
                    {!aiNarrative && (
                      <button 
                        onClick={() => fetchAIInsights()} 
                        className="mt-8 w-full py-5 bg-indigo-600 text-white rounded-[1.75rem] font-black text-[13px] uppercase tracking-[0.2em] shadow-2xl shadow-indigo-100 active:scale-95 transition-all"
                      >
                        {t.notifications.refresh}
                      </button>
                    )}
                  </>
                )}
              </Card>
            </section>

            <section className="pb-16">
               <SectionHeader title={t.analytics.suggestions} icon={<Lightbulb size={16} className="text-indigo-600" strokeWidth={2.5} />} />
               <div className="grid grid-cols-2 gap-4">
                 <div className="p-6 bg-white/60 backdrop-blur-md rounded-[2.25rem] border border-white/60 shadow-sm flex flex-col gap-4 transition-all hover:bg-white/80 hover:shadow-xl group">
                    <div className="w-10 h-10 rounded-2xl bg-amber-50 flex items-center justify-center transition-all group-hover:rotate-12"><AlertCircle size={22} className="text-amber-500" strokeWidth={2.5} /></div>
                    <p className="text-[11px] font-black text-slate-800 leading-snug uppercase tracking-wider opacity-80">Review large {categoryStats[0]?.name} bills</p>
                 </div>
                 <div className="p-6 bg-white/60 backdrop-blur-md rounded-[2.25rem] border border-white/60 shadow-sm flex flex-col gap-4 transition-all hover:bg-white/80 hover:shadow-xl group">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-50 flex items-center justify-center transition-all group-hover:rotate-12"><CheckCircle2 size={22} className="text-emerald-500" strokeWidth={2.5} /></div>
                    <p className="text-[11px] font-black text-slate-800 leading-snug uppercase tracking-wider opacity-80">Tax reporting ready for period</p>
                 </div>
               </div>
            </section>
          </>
        )}
      </div>
    );
  };

  const AddExpenseView = () => {
    const [mode, setMode] = useState<'choice' | 'manual'>('choice');
    const [amount, setAmount] = useState('');
    const [tax, setTax] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [subcategoryId, setSubcategoryId] = useState('');
    const [manualCurrency, setManualCurrency] = useState<Currency>(profile.currency);
    const selectedCategory = useMemo(() => CATEGORIES.find(c => c.id === categoryId), [categoryId]);

    if (isScanning) return <div className="h-screen flex flex-col items-center justify-center bg-white/40 backdrop-blur-xl px-10 text-center"><Loader2 className="animate-spin text-indigo-600 mb-8" size={64} /><p className="font-Cairo font-black text-indigo-900 text-2xl tracking-tight leading-tight">{isRTL ? 'جاري التحليل الذكي للفاتورة...' : 'AI Extracting Receipt Details...'}</p><p className="text-slate-400 font-bold mt-4 uppercase text-[11px] tracking-[0.25em] opacity-60">Just a few seconds</p></div>;

    return mode === 'choice' ? (
      <div className="space-y-10 animate-in slide-in-from-bottom-12 duration-600" dir={isRTL ? 'rtl' : 'ltr'}>
        <h1 className="text-4xl font-black tracking-tight leading-none">{t.add.title}</h1>
        <div className="grid grid-cols-1 gap-6">
          <label className="p-10 bg-white/50 backdrop-blur-md border border-white/80 rounded-[3rem] shadow-2xl flex items-center gap-8 cursor-pointer hover:bg-white transition-all group overflow-hidden relative active:scale-[0.98]">
            <div className="absolute top-0 right-0 w-40 h-40 bg-indigo-50/50 rounded-full blur-3xl -mr-20 -mt-20 transition-all group-hover:bg-indigo-100/50"></div>
            <input type="file" className="hidden" onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setIsScanning(true);
              const reader = new FileReader();
              reader.onloadend = async () => {
                const base64 = (reader.result as string).split(',')[1];
                const result = await scanReceipt(base64);
                if (result) {
                  handleAddTransaction({
                    amount: result.amount || 0,
                    subtotal: result.subtotal || result.amount,
                    tax: result.tax || 0,
                    merchant: result.merchant || (isRTL ? 'التاجر' : 'Merchant'),
                    date: result.date || new Date().toISOString().split('T')[0],
                    categoryId: result.categoryId || 'miscellaneous',
                    subcategoryId: 'other'
                  });
                }
                setIsScanning(false);
              };
              reader.readAsDataURL(file);
            }} />
            <div className="bg-indigo-600 p-6 rounded-[2rem] text-white shadow-2xl transition-all group-hover:scale-110 group-hover:rotate-6 shadow-indigo-200 z-10"><Camera size={40} strokeWidth={2.5} /></div>
            <div className="z-10"><p className="text-3xl font-black text-slate-800 tracking-tight leading-none">{t.add.scan}</p><p className="text-[11px] font-black text-slate-400 mt-4 uppercase tracking-[0.2em] opacity-80">Faster with AI extraction</p></div>
          </label>
          <button onClick={() => setMode('manual')} className="p-10 bg-white/50 backdrop-blur-md border border-white/80 rounded-[3rem] shadow-2xl flex items-center gap-8 hover:bg-white transition-all group overflow-hidden relative active:scale-[0.98]">
            <div className="absolute top-0 right-0 w-40 h-40 bg-emerald-50/50 rounded-full blur-3xl -mr-20 -mt-20 transition-all group-hover:bg-emerald-100/50"></div>
            <div className="bg-emerald-500 p-6 rounded-[2rem] text-white shadow-2xl transition-all group-hover:scale-110 group-hover:-rotate-6 shadow-emerald-200 z-10"><Edit3 size={40} strokeWidth={2.5} /></div>
            <div className="z-10"><p className="text-3xl font-black text-slate-800 tracking-tight leading-none">{t.add.manual}</p><p className="text-[11px] font-black text-slate-400 mt-4 uppercase tracking-[0.2em] opacity-80">Precise control over logs</p></div>
          </button>
        </div>
      </div>
    ) : (
      <div className="space-y-8 pb-32 animate-in slide-in-from-right-12 duration-600" dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="flex items-center gap-6 px-1">
          <button onClick={() => setMode('choice')} className="p-4 bg-white shadow-xl border border-slate-100 rounded-[1.5rem] text-slate-400 transition-all active:scale-90 hover:text-indigo-600"><ArrowLeft size={28} strokeWidth={2.5} className={isRTL ? 'rotate-180' : ''}/></button>
          <h1 className="text-3xl font-black tracking-tight leading-none">{t.add.manual}</h1>
        </div>
        
        <div className="space-y-8 px-1">
          <div className="space-y-3">
            <label className="text-[11px] font-black text-slate-400 uppercase tracking-[0.25em] px-2 opacity-70">Category</label>
            <div className="relative">
              <select value={categoryId} onChange={e => { setCategoryId(e.target.value); setSubcategoryId(''); }} className="w-full h-20 px-8 bg-white/70 backdrop-blur-sm border-2 border-white/60 rounded-[2rem] font-black text-slate-800 outline-none appearance-none shadow-xl focus:border-indigo-300 transition-all text-lg">
                <option value="" disabled>{isRTL ? 'اختر الفئة الرئيسية' : 'Select Main Category'}</option>
                {CATEGORIES.map(cat => <option key={cat.id} value={cat.id}>{isRTL ? cat.nameAr : cat.nameEn}</option>)}
              </select>
              <ChevronDown className={`absolute ${isRTL ? 'left-8' : 'right-8'} top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none`} size={24} />
            </div>
          </div>

          {categoryId && (
            <div className="space-y-3 animate-in fade-in slide-in-from-top-6 duration-500">
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-[0.25em] px-2 opacity-70">Subcategory</label>
              <div className="relative">
                <select value={subcategoryId} onChange={e => setSubcategoryId(e.target.value)} className="w-full h-20 px-8 bg-white/70 backdrop-blur-sm border-2 border-white/60 rounded-[2rem] font-black text-slate-800 outline-none appearance-none shadow-xl focus:border-indigo-300 transition-all text-lg">
                  <option value="" disabled>{isRTL ? 'اختر الفئة الفرعية' : 'Select Subcategory'}</option>
                  {selectedCategory?.subcategories.map(sub => <option key={sub.id} value={sub.id}>{isRTL ? sub.nameAr : sub.nameEn}</option>)}
                </select>
                <ChevronDown className={`absolute ${isRTL ? 'left-8' : 'right-8'} top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none`} size={24} />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-3">
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-[0.25em] px-2 opacity-70">{t.add.amount}</label>
              <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" className={`w-full h-20 text-3xl font-black px-8 bg-white/70 backdrop-blur-sm border-2 border-white/60 rounded-[2rem] outline-none shadow-xl focus:border-indigo-300 transition-all placeholder:text-slate-200 ${isRTL ? 'text-right' : 'text-left'}`} />
            </div>
            <div className="space-y-3">
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-[0.25em] px-2 opacity-70">{t.add.tax}</label>
              <input type="number" value={tax} onChange={e => setTax(e.target.value)} placeholder="0.00" className={`w-full h-20 text-3xl font-black px-8 bg-white/70 backdrop-blur-sm border-2 border-white/60 rounded-[2rem] outline-none shadow-xl focus:border-indigo-300 transition-all placeholder:text-slate-200 ${isRTL ? 'text-right' : 'text-left'}`} />
            </div>
          </div>
          
          <button 
            onClick={() => {
              handleAddTransaction({ amount: parseFloat(amount) || 0, tax: parseFloat(tax) || 0, merchant: isRTL ? 'مصروف يدوياً' : 'Manual Expense', categoryId, subcategoryId, date: new Date().toISOString().split('T')[0] });
              setAmount(''); setTax(''); setCategoryId(''); setSubcategoryId(''); setMode('choice');
            }} 
            disabled={!amount || !categoryId || !subcategoryId}
            className="w-full py-7 bg-indigo-600 text-white rounded-[2.5rem] font-black text-2xl shadow-2xl mt-6 disabled:opacity-40 transition-all hover:bg-indigo-700 active:scale-[0.98] shadow-indigo-100 transform translate-y-2 tracking-tight"
          >
            {t.add.save}
          </button>
        </div>
      </div>
    );
  };

  const NotificationsView = () => (
    <div className="space-y-10 pb-32 animate-in fade-in duration-700" dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="flex justify-between items-center bg-white/60 backdrop-blur-md p-8 rounded-[3rem] shadow-2xl border-2 border-white/60">
        <div className="flex flex-col">
          <h1 className="text-3xl font-black tracking-tight leading-none">{t.notifications.title}</h1>
          <p className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.2em] mt-3 opacity-80">{isRTL ? 'توصيات مالية' : 'AI Powered Insights'}</p>
        </div>
        <button onClick={() => fetchAIInsights()} disabled={isRefreshingInsights} className="p-4 bg-indigo-600 text-white rounded-[1.5rem] shadow-2xl shadow-indigo-100 transition-all hover:scale-110 active:scale-90 border-4 border-indigo-400/20">{isRefreshingInsights ? <RefreshCw className="animate-spin" size={24} /> : <RefreshCw size={24} />}</button>
      </div>
      {notifications.length === 0 ? <p className="text-center opacity-30 py-32 font-black uppercase tracking-[0.3em] text-[11px]">No insights available</p> : (
        <div className="space-y-5">
          {notifications.map(n => <Card key={n.id} className="border-r-[6px] border-indigo-500 shadow-2xl shadow-indigo-50/20 hover:shadow-indigo-100/40 p-8"><h4 className="font-black text-indigo-950 text-xl mb-3 leading-tight tracking-tight">{isRTL ? n.titleAr : n.titleEn}</h4><p className="text-[14px] text-slate-500 font-bold leading-relaxed opacity-80">{isRTL ? n.messageAr : n.messageEn}</p></Card>)}
        </div>
      )}
    </div>
  );

  const ProfileView = () => {
    const [isEditing, setIsEditing] = useState(false);
    const [draft, setDraft] = useState<UserProfile>({ ...profile });

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onloadend = () => {
        setDraft(d => ({ ...d, avatar: reader.result as string }));
      };
      reader.readAsDataURL(file);
    };

    const handleSave = () => {
      setProfile(draft);
      setIsEditing(false);
    };

    return (
      <div className="space-y-10 pb-32 animate-in fade-in slide-in-from-bottom-16 duration-1000 ease-out" dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="flex justify-between items-end px-2">
          <div>
            <h1 className="text-5xl font-black text-slate-900 tracking-tighter leading-none">Profile</h1>
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.4em] mt-4 opacity-50 italic">Personal Dashboard</p>
          </div>
          <button 
            onClick={() => { if(isEditing) handleSave(); else setIsEditing(true); }}
            className={`px-8 py-4 rounded-[1.75rem] font-black flex items-center gap-3 transition-all duration-500 transform active:scale-95 shadow-2xl text-[13px] uppercase tracking-widest ${isEditing ? 'bg-emerald-500 text-white shadow-emerald-300' : 'bg-white/80 backdrop-blur-md text-indigo-600 border-2 border-white'}`}
          >
            {isEditing ? <><Save size={20} strokeWidth={2.5} /> {t.profile.save}</> : <><Edit3 size={20} strokeWidth={2.5} /> {t.profile.edit}</>}
          </button>
        </div>

        {/* Hero Card */}
        <div className="relative group perspective-2000">
          <Card className="relative p-0 overflow-hidden border-none shadow-2xl bg-white/40 backdrop-blur-xl flex flex-col items-center">
            <div className={`absolute top-0 left-0 w-full h-56 transition-all duration-1000 ${isEditing ? 'bg-gradient-to-br from-emerald-400 to-emerald-600' : 'bg-gradient-to-br from-indigo-500 to-indigo-700'} shadow-inner`}>
              <div className="absolute inset-0 opacity-15 mix-blend-overlay bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
              <div className="absolute -bottom-24 left-0 right-0 h-48 bg-white/30 backdrop-blur-xl rounded-[100%] scale-x-125 translate-y-12"></div>
            </div>

            <div className="relative pt-20 pb-12 flex flex-col items-center w-full px-8">
              <div className="relative">
                <div className={`w-48 h-48 rounded-[4.5rem] transition-all duration-1000 bg-white p-2.5 shadow-[0_40px_80px_-15px_rgba(0,0,0,0.2)] ${isEditing ? 'scale-110 rotate-6 border-emerald-100' : 'hover:scale-105 hover:-rotate-3 border-indigo-50'}`}>
                  <div className="w-full h-full rounded-[4rem] bg-slate-100 overflow-hidden flex items-center justify-center text-7xl font-black text-indigo-600/20 uppercase shadow-inner border-4 border-white">
                    {draft.avatar ? (
                      <img src={draft.avatar} alt="Avatar" className="w-full h-full object-cover transition-transform duration-700 hover:scale-110" />
                    ) : (
                      draft.name?.[0] || 'U'
                    )}
                  </div>
                </div>
                {isEditing && (
                  <label className="absolute bottom-1 right-1 w-16 h-16 bg-white rounded-[1.75rem] shadow-2xl border-4 border-emerald-50 flex items-center justify-center text-emerald-600 cursor-pointer hover:bg-emerald-100 transition-all animate-in zoom-in-50 duration-300">
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                    <CameraLucide size={32} strokeWidth={2.5} />
                  </label>
                )}
              </div>

              <div className="mt-12 text-center w-full">
                {isEditing ? (
                  <div className="space-y-6 max-w-sm mx-auto">
                    <div className="space-y-2">
                       <label className="text-[10px] font-black text-emerald-600 uppercase tracking-widest block text-center opacity-80">Full Identity</label>
                       <input 
                         type="text" 
                         value={draft.name} 
                         onChange={e => setDraft({...draft, name: e.target.value})}
                         placeholder={t.profile.fullName}
                         className="w-full text-4xl font-black text-center bg-white/90 border-2 border-emerald-100 rounded-[2rem] px-8 py-5 outline-none focus:border-emerald-400 focus:ring-4 focus:ring-emerald-50 transition-all shadow-xl tracking-tight"
                       />
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-black text-emerald-600 uppercase tracking-widest block text-center opacity-80">Personal Motto</label>
                       <textarea 
                         value={draft.bio} 
                         onChange={e => setDraft({...draft, bio: e.target.value})}
                         placeholder={t.profile.bio}
                         rows={2}
                         className="w-full text-center bg-white/90 border-2 border-emerald-100 rounded-[1.5rem] px-8 py-4 font-black text-slate-500 outline-none focus:border-emerald-400 focus:ring-4 focus:ring-emerald-50 transition-all resize-none shadow-xl text-sm"
                       />
                    </div>
                  </div>
                ) : (
                  <>
                    <h2 className="text-4xl font-black text-slate-900 tracking-tight leading-none">{profile.name}</h2>
                    <p className="text-slate-400 font-bold mt-6 text-[16px] max-w-[85%] mx-auto opacity-70 leading-relaxed italic">"{profile.bio || 'Managing finances with Al Murshid Smart AI.'}"</p>
                    <div className="flex gap-4 justify-center mt-10">
                      <span className="px-6 py-2.5 bg-indigo-600/10 text-indigo-600 text-[11px] font-black rounded-full uppercase tracking-[0.2em] shadow-sm border border-indigo-100/50">Premium Tier</span>
                      <span className="px-6 py-2.5 bg-emerald-600/10 text-emerald-600 text-[11px] font-black rounded-full uppercase tracking-[0.2em] shadow-sm border border-emerald-100/50">Verified User</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </Card>
        </div>

        {/* Personal Info Section */}
        <div className="space-y-6">
          <SectionHeader title={t.profile.personalInfo} icon={<AlignLeft size={16} className="opacity-40" strokeWidth={2.5} />} />
          <Card className="p-0 border-2 border-white/60 overflow-hidden shadow-2xl bg-white/60 backdrop-blur-md">
            <div className="divide-y divide-slate-100/60">
              <div className="p-8 space-y-10">
                <div className="flex items-center gap-8 group">
                  <div className="w-18 h-18 rounded-[2rem] bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0 shadow-lg transition-all group-hover:rotate-12 border-2 border-white group-hover:scale-110">
                    <Mail size={32} strokeWidth={2} />
                  </div>
                  <div className="flex-1">
                    <p className="text-[11px] font-black text-slate-400 uppercase mb-2 tracking-[0.3em] opacity-80">{t.profile.email}</p>
                    {isEditing ? (
                      <input 
                        type="email" 
                        value={draft.email} 
                        onChange={e => setDraft({...draft, email: e.target.value})}
                        className="w-full bg-white border-2 border-emerald-50 rounded-2xl px-6 py-4 font-black text-slate-800 outline-none focus:border-emerald-400 focus:ring-4 focus:ring-emerald-50 transition-all shadow-inner"
                      />
                    ) : (
                      <p className="font-black text-slate-800 text-[17px] tracking-tight truncate">{profile.email || '-'}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-8 group">
                  <div className="w-18 h-18 rounded-[2rem] bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0 shadow-lg transition-all group-hover:rotate-12 border-2 border-white group-hover:scale-110">
                    <Phone size={32} strokeWidth={2} />
                  </div>
                  <div className="flex-1">
                    <p className="text-[11px] font-black text-slate-400 uppercase mb-2 tracking-[0.3em] opacity-80">{t.profile.phone}</p>
                    {isEditing ? (
                      <input 
                        type="tel" 
                        value={draft.phone} 
                        onChange={e => setDraft({...draft, phone: e.target.value})}
                        className="w-full bg-white border-2 border-emerald-50 rounded-2xl px-6 py-4 font-black text-slate-800 outline-none focus:border-emerald-400 focus:ring-4 focus:ring-emerald-50 transition-all shadow-inner"
                      />
                    ) : (
                      <p className="font-black text-slate-800 text-[17px] tracking-tight" dir="ltr">{profile.phone || '-'}</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-white/40 p-7 flex justify-between items-center transition-all hover:bg-white/60 cursor-pointer group">
                <div className="flex items-center gap-6">
                  <div className="w-12 h-12 rounded-[1.25rem] bg-white flex items-center justify-center text-indigo-500 shadow-xl border border-slate-50 transition-all group-hover:scale-110 group-hover:rotate-6">
                    <ShieldCheck size={26} strokeWidth={2.5} />
                  </div>
                  <span className="text-[13px] font-black text-slate-700 uppercase tracking-[0.3em] opacity-70">Security Protocol</span>
                </div>
                <div className="p-2 bg-slate-50 rounded-full group-hover:bg-indigo-50 transition-colors">
                   <ChevronRight size={22} className="text-slate-300 group-hover:text-indigo-600 transition-transform group-hover:translate-x-1" strokeWidth={3} />
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Settings Section */}
        <div className="space-y-6">
          <SectionHeader title={t.profile.settings} icon={<Settings2 size={16} className="opacity-40" strokeWidth={2.5} />} />
          <Card className="p-0 border-2 border-white/60 overflow-hidden shadow-2xl bg-white/60 backdrop-blur-md">
            <div className="divide-y divide-slate-100/60">
              <div className="p-8 flex items-center justify-between group">
                <div className="flex items-center gap-8">
                  <div className="w-18 h-18 rounded-[2rem] bg-indigo-50 text-indigo-600 flex items-center justify-center transition-all group-hover:scale-110 shadow-lg border-2 border-white group-hover:rotate-6">
                    <Globe size={32} strokeWidth={2} />
                  </div>
                  <div>
                    <p className="text-[11px] font-black text-slate-400 uppercase mb-2 tracking-[0.3em] opacity-80">{t.profile.language}</p>
                    <p className="font-black text-slate-800 text-[17px] tracking-tight">{profile.language === 'en' ? 'English' : 'العربية'}</p>
                  </div>
                </div>
                <div className="flex bg-slate-200/50 p-1.5 rounded-[1.5rem] gap-2 shadow-inner backdrop-blur-sm border border-white/40">
                  <button 
                    onClick={() => setProfile({...profile, language: 'en'})}
                    className={`px-8 py-3.5 rounded-2xl text-[12px] font-black uppercase tracking-widest transition-all ${profile.language === 'en' ? 'bg-white shadow-2xl text-indigo-600 scale-105 ring-1 ring-indigo-50' : 'text-slate-500 opacity-60 hover:opacity-100'}`}
                  >EN</button>
                  <button 
                    onClick={() => setProfile({...profile, language: 'ar'})}
                    className={`px-8 py-3.5 rounded-2xl text-[12px] font-black uppercase tracking-widest transition-all font-Cairo ${profile.language === 'ar' ? 'bg-white shadow-2xl text-indigo-600 scale-105 ring-1 ring-indigo-50' : 'text-slate-500 opacity-60 hover:opacity-100'}`}
                  >AR</button>
                </div>
              </div>

              <div className="p-8 flex items-center justify-between group">
                <div className="flex items-center gap-8">
                  <div className="w-18 h-18 rounded-[2rem] bg-amber-50 text-amber-600 flex items-center justify-center transition-all group-hover:scale-110 shadow-lg border-2 border-white group-hover:rotate-6">
                    <CreditCard size={32} strokeWidth={2} />
                  </div>
                  <div>
                    <p className="text-[11px] font-black text-slate-400 uppercase mb-2 tracking-[0.3em] opacity-80">{t.profile.currency}</p>
                    <p className="font-black text-slate-800 text-[17px] tracking-tight">{profile.currency}</p>
                  </div>
                </div>
                <div className="relative">
                  <select 
                    value={profile.currency}
                    onChange={e => setProfile({...profile, currency: e.target.value as Currency})}
                    className="bg-white/90 backdrop-blur-md text-[13px] font-black uppercase tracking-widest pl-7 pr-16 py-4.5 rounded-3xl outline-none appearance-none cursor-pointer shadow-xl border-2 border-white hover:border-amber-100 transition-all focus:border-amber-300 focus:ring-4 focus:ring-amber-50"
                  >
                    {GCC_CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code}</option>)}
                  </select>
                  <ChevronDown size={24} className={`absolute ${isRTL ? 'left-7' : 'right-7'} top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none opacity-60`} strokeWidth={3} />
                </div>
              </div>

              <div className="p-8 flex justify-between items-center text-indigo-600 font-black text-[14px] uppercase tracking-[0.3em] cursor-pointer hover:bg-white/60 transition-all group">
                <div className="flex items-center gap-8">
                   <div className="w-18 h-18 rounded-[2rem] bg-slate-50 text-slate-500 flex items-center justify-center shadow-lg group-hover:rotate-12 transition-all border-2 border-white group-hover:scale-110">
                    <Settings2 size={32} strokeWidth={2} />
                  </div>
                  <span className="opacity-80 group-hover:opacity-100 group-hover:translate-x-1 transition-all">Advanced Logic</span>
                </div>
                <div className="p-2 bg-slate-50 rounded-full group-hover:bg-indigo-50 transition-colors">
                   <ChevronRight size={24} className="text-slate-300 group-hover:text-indigo-600 transition-transform group-hover:translate-x-1" strokeWidth={3} />
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Exit Actions */}
        <div className="pt-10 pb-24">
          <button 
            onClick={() => { setIsAuthenticated(false); setAppState('welcome'); }}
            className="w-full py-8 bg-white/60 backdrop-blur-2xl text-rose-500 rounded-[3.5rem] font-black flex items-center justify-center gap-5 shadow-[0_40px_80px_-20px_rgba(244,63,94,0.25)] border-2 border-white hover:bg-rose-100/40 hover:text-rose-600 transition-all group relative overflow-hidden active:scale-[0.98] active:shadow-xl"
          >
            <div className="absolute inset-0 bg-rose-500/0 group-hover:bg-rose-500/5 transition-colors"></div>
            <div className="p-3 bg-rose-50 rounded-2xl group-hover:scale-110 group-hover:rotate-12 transition-all">
               <LogOut size={30} strokeWidth={3} />
            </div>
            <span className="text-2xl uppercase tracking-[0.25em] font-Cairo leading-none">{isRTL ? 'خروج من المرشد' : 'LEAVE MURSHID'}</span>
          </button>
          <p className="text-center text-[10px] font-black text-slate-300 uppercase tracking-[0.5em] mt-8 opacity-60">Version 5.4.1 Build 2025</p>
        </div>
      </div>
    );
  };

  if (appState === 'welcome') return <WelcomeView />;
  if (appState === 'currency') return <CurrencyView />;
  if (appState === 'auth') return <AuthView />;

  return (
    <div className="min-h-screen bg-transparent text-slate-900 relative" dir={isRTL ? 'rtl' : 'ltr'}>
      <main className="max-w-md mx-auto px-6 pt-12 relative h-[calc(100vh-120px)] flex flex-col no-scrollbar">
        {activeTab === 'summary' && <SummaryView />}
        {activeTab === 'analytics' && <AnalyticsView />}
        {activeTab === 'add' && <AddExpenseView />}
        {activeTab === 'notifications' && <NotificationsView />}
        {activeTab === 'profile' && <ProfileView />}
      </main>
      
      <nav className="fixed bottom-10 left-1/2 -translate-x-1/2 w-[92%] max-w-sm bg-white/80 backdrop-blur-2xl shadow-[0_30px_70px_-20px_rgba(0,0,0,0.15)] rounded-[4rem] px-4 py-4 z-50 flex items-center justify-between border-2 border-white/60">
        <TabButton active={activeTab === 'summary'} icon={Wallet} label={t.tabs.summary} onClick={() => setActiveTab('summary')} />
        <TabButton active={activeTab === 'analytics'} icon={BarChart2} label={t.tabs.analytics} onClick={() => setActiveTab('analytics')} />
        <button onClick={() => setActiveTab('add')} className="w-18 h-18 rounded-[2.5rem] bg-indigo-600 text-white flex items-center justify-center shadow-[0_20px_40px_-10px_rgba(79,70,229,0.5)] hover:scale-110 active:scale-90 transition-all -mt-14 border-4 border-white/90 p-5"><Plus size={40} strokeWidth={4} /></button>
        <TabButton active={activeTab === 'notifications'} icon={Sparkles} label={t.tabs.notifications} onClick={() => setActiveTab('notifications')} />
        <TabButton active={activeTab === 'profile'} icon={User} label={t.tabs.profile} onClick={() => setActiveTab('profile')} />
      </nav>
    </div>
  );
};

export default App;
