import React, { createContext, useContext, useState } from 'react';

export type Language = 'en' | 'te' | 'hi';

const translations: Record<Language, Record<string, string>> = {
  en: {
    brand: 'KisanKart',
    tagline: 'Connecting farmers and business buyers through one marketplace',
    heroTitle: 'Connecting Farmers. Empowering Businesses.',
    heroSubtitle:
      'Discover fresh agricultural products, connect directly with farmers, negotiate fair prices, and simplify bulk purchasing—all in one marketplace.',
    exploreMarketplace: 'Explore Marketplace',
    joinAsFarmer: 'Join as a Farmer',
    registerAsBuyer: 'Register as a Buyer',
    navHome: 'Home',
    navMarketplace: 'Marketplace',
    navFarmers: 'Farmers',
    navCalendar: 'Seasonal Calendar',
    navHowItWorks: 'How It Works',
    navAbout: 'About Us',
    navContact: 'Contact',
    login: 'Login',
    register: 'Register',
    dashboard: 'Dashboard',
  },
  te: {
    brand: 'కిసాన్‌కార్ట్',
    tagline: 'రైతులు మరియు వ్యాపార కొనుగోలుదారులను ఒకే మార్కెట్‌లో కలపడం',
    heroTitle: 'రైతులను కలపండి. వ్యాపారాలను బలోపేతం చేయండి.',
    heroSubtitle:
      'తాజా వ్యవసాయ ఉత్పత్తులను కనుగొనండి, రైతులతో నేరుగా కనెక్ట్ అవ్వండి, న్యాయమైన ధరలను బేరం చేయండి మరియు బల్క్ కొనుగోళ్లను సులభతరం చేయండి.',
    exploreMarketplace: 'మార్కెట్‌ప్లేస్ చూడండి',
    joinAsFarmer: 'రైతుగా చేరండి',
    registerAsBuyer: 'కొనుగోలుదారుగా నమోదు చేయండి',
    navHome: 'హోమ్',
    navMarketplace: 'మార్కెట్‌ప్లేస్',
    navFarmers: 'రైతులు',
    navCalendar: 'సీజనల్ క్యాలెండర్',
    navHowItWorks: 'ఎలా పనిచేస్తుంది',
    navAbout: 'మా గురించి',
    navContact: 'సంప్రదించండి',
    login: 'లాగిన్',
    register: 'నమోదు',
    dashboard: 'డ్యాష్‌బోర్డ్',
  },
  hi: {
    brand: 'किसानकार्ट',
    tagline: 'किसानों और व्यापारिक खरीदारों को एक मंच पर जोड़ना',
    heroTitle: 'किसानों को जोड़ना। व्यापार को सशक्त बनाना।',
    heroSubtitle:
      'ताज़ा कृषि उत्पाद खोजें, सीधे किसानों से जुड़ें, उचित मूल्य पर बातचीत करें और थोक खरीदारी को आसान बनाएं—सब एक ही मार्केटप्लेस में।',
    exploreMarketplace: 'मार्केटप्लेस देखें',
    joinAsFarmer: 'किसान के रूप में जुड़ें',
    registerAsBuyer: 'खरीदार के रूप में पंजीकरण करें',
    navHome: 'होम',
    navMarketplace: 'मार्केटप्लेस',
    navFarmers: 'किसान',
    navCalendar: 'मौसमी कैलेंडर',
    navHowItWorks: 'यह कैसे काम करता है',
    navAbout: 'हमारे बारे में',
    navContact: 'संपर्क करें',
    login: 'लॉगिन',
    register: 'पंजीकरण',
    dashboard: 'डैशबोर्ड',
  },
};

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => (localStorage.getItem('kisankart_lang') as Language) || 'en');

  const setLang = (next: Language) => {
    setLangState(next);
    localStorage.setItem('kisankart_lang', next);
  };

  const t = (key: string) => translations[lang][key] || translations.en[key] || key;

  return <LanguageContext.Provider value={{ lang, setLang, t }}>{children}</LanguageContext.Provider>;
};

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
