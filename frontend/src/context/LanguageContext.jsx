import { createContext, useContext, useState } from 'react';

const LanguageContext = createContext(null);
const STORAGE_KEY = 'agrisense:lang';

const TRANSLATIONS = {
  en: {
    langName: 'English',
    farmer: 'Farmer',
    setLocation: 'Set Farm Location',
    searchPlaceholder: 'Search crops, tools...',
    nav: {
      Home: 'Home',
      'AI Assistant': 'AI Assistant',
      'Adaptive AI': 'Adaptive AI',
      'Crop Advisor': 'Crop Advisor',
      'Crop Compare': 'Crop Compare',
      'Growth Tracker': 'Growth Tracker',
      'Crop Rotation': 'Crop Rotation',
      'Disease Scan': 'Disease Scan',
      'Pest Radar': 'Pest Radar',
      Weather: 'Weather',
      Irrigation: 'Irrigation',
      Fertilizer: 'Fertilizer',
      'Soil Health Card': 'Soil Health Card',
      'Mandi Rates': 'Mandi Rates',
      'Yield & Profit': 'Yield & Profit',
      Expenses: 'Expenses',
      'Farm Budget': 'Farm Budget',
      'Farm Report': 'Farm Report',
      'Gov. Schemes': 'Gov. Schemes',
      Profile: 'Profile',
    },
  },
  mr: {
    langName: 'मराठी',
    farmer: 'शेतकरी',
    setLocation: 'शेताचे ठिकाण निवडा',
    searchPlaceholder: 'पीक, हवामान, बाजारभाव शोधा...',
    nav: {
      Home: 'मुख्यपृष्ठ',
      'AI Assistant': 'AI कृषी सल्लागार',
      'Adaptive AI': 'अॅडॅप्टिव्ह AI',
      'Crop Advisor': 'पीक सल्ला',
      'Crop Compare': 'पीक तुलना',
      'Growth Tracker': 'पीक वाढ टप्पे',
      'Crop Rotation': 'पीक फेरपालट',
      'Disease Scan': 'रोग तपासणी',
      'Pest Radar': 'कीड व रोग अलर्ट',
      Weather: 'हवामान अंदाज',
      Irrigation: 'सिंचन नियोजन',
      Fertilizer: 'खत सल्ला',
      'Soil Health Card': 'मृदा आरोग्य पत्रिका',
      'Mandi Rates': 'बाजारभाव (APMC)',
      'Yield & Profit': 'उत्पन्न व नफा',
      Expenses: 'शेती खर्च',
      'Farm Budget': 'शेती अंदाजपत्रक',
      'Farm Report': 'शेती अहवाल',
      'Gov. Schemes': 'शासकीय योजना',
      Profile: 'प्रोफाइल',
    },
  },
  hi: {
    langName: 'हिंदी',
    farmer: 'किसान',
    setLocation: 'खेत का स्थान चुनें',
    searchPlaceholder: 'फसल, मौसम, मंडी भाव खोजें...',
    nav: {
      Home: 'होम',
      'AI Assistant': 'AI कृषि सहायक',
      'Adaptive AI': 'एडैप्टिव AI',
      'Crop Advisor': 'फसल सलाह',
      'Crop Compare': 'फसल तुलना',
      'Growth Tracker': 'फसल विकास चरण',
      'Crop Rotation': 'फसल चक्र',
      'Disease Scan': 'रोग जांच',
      'Pest Radar': 'कीट और रोग अलर्ट',
      Weather: 'मौसम सलाह',
      Irrigation: 'सिंचाई योजना',
      Fertilizer: 'उर्वरक सलाह',
      'Soil Health Card': 'मृदा स्वास्थ्य कार्ड',
      'Mandi Rates': 'मंडी भाव (APMC)',
      'Yield & Profit': 'उपज और लाभ',
      Expenses: 'खेती खर्च',
      'Farm Budget': 'फार्म बजट',
      'Farm Report': 'फार्म रिपोर्ट',
      'Gov. Schemes': 'सरकारी योजनाएं',
      Profile: 'प्रोफाइल',
    },
  },
};

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved && TRANSLATIONS[saved] ? saved : 'en';
    } catch {
      return 'en';
    }
  });

  const setLang = (newLang) => {
    if (!TRANSLATIONS[newLang]) return;
    setLangState(newLang);
    try {
      localStorage.setItem(STORAGE_KEY, newLang);
    } catch {
      // ignore
    }
  };

  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, languages: TRANSLATIONS }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
