import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';

// ── Translation Dictionaries (English & Bengali) ───────────────────
const TRANSLATIONS = {
  en: {
    // Brand & Header
    'brand.name': 'MediFind',
    'brand.tagline': 'Find Care. Feel Better.',
    'brand.doctorPortal': 'Doctor Portal',
    'brand.hospitalPortal': 'Hospital Portal',

    // Navigation
    'nav.home': 'Home',
    'nav.doctors': 'Find Doctors',
    'nav.hospitals': 'Hospitals & Beds',
    'nav.appointments': 'My Appointments',
    'nav.profile': 'My Profile',
    'nav.emergency': 'Emergency Help',
    'nav.login': 'Login',
    'nav.register': 'Register',
    'nav.logout': 'Logout',
    'nav.dashboard': 'Dashboard',
    'nav.language': 'Language',
    'nav.settings': 'Settings',

    // User Dashboard Hero
    'hero.title': 'Find Certified Doctors & Emergency Hospital Beds in Real Time',
    'hero.subtitle': 'Book verified specialist appointments, check live ICU and general bed availability, and request rapid GPS-tracked emergency ambulance response across India.',
    'hero.findDoctorBtn': 'Find Verified Doctors',
    'hero.emergencyBedBtn': 'Check Live Bed Availability',
    'hero.stat.hospitals': 'Verified Hospitals',
    'hero.stat.doctors': 'Specialist Doctors',
    'hero.stat.beds': 'Live Hospital Beds',
    'hero.stat.support': 'Emergency Support',

    // Healthcare Search
    'search.placeholder': 'Search doctors, clinics, hospitals, specialties...',
    'search.locationPlaceholder': 'City, state, or PIN code',
    'search.allSpecialties': 'All Specialties',
    'search.allCities': 'All Cities',
    'search.button': 'Search Healthcare',

    // Hospital Dashboard Tabs
    'hosp.tab.overview': 'Overview & Operations Center',
    'hosp.tab.capacity': 'Bed & Emergency Capacity',
    'hosp.tab.profile': 'Hospital Profile & Geolocation',
    'hosp.tab.staffServices': 'Medical Staff & Services',

    // Medical Staff & Services Manager
    'staff.sectionTitle': 'Medical Staff & Clinical Workforce',
    'staff.sectionDesc': 'Enter certified counts for full-time medical and healthcare personnel.',
    'staff.workforceTotal': 'Workforce Total',
    'staff.consultantDoctors': 'Consultant Doctors',
    'staff.consultantDoctorsDesc': 'Attending physicians & surgeons',
    'staff.registeredNurses': 'Registered Nurses',
    'staff.registeredNursesDesc': 'Staff nurses & ICU specialists',
    'staff.medicalSpecialists': 'Medical Specialists',
    'staff.medicalSpecialistsDesc': 'Department heads & superspecialists',
    'staff.paramedicalStaff': 'Paramedical Staff',
    'staff.paramedicalStaffDesc': 'Lab technicians, radiographers & EMTs',

    // Specialty Departments
    'depts.sectionTitle': 'Specialty Clinical Departments',
    'depts.sectionDesc': 'Manage the medical wings and specialty clinics operational at your hospital.',
    'depts.activeLabel': 'Active Departments',
    'depts.empty': 'No specialty department information available.',
    'depts.inputPlaceholder': 'Enter custom department (e.g. Nephrology, Plastic Surgery)...',
    'depts.addBtn': 'Add Department',
    'depts.suggestionsLabel': 'Quick Suggestions (Click to Add):',

    // Hospital Services
    'services.sectionTitle': 'Hospital Services & Medical Facilities',
    'services.sectionDesc': 'Enable or disable specialized healthcare wings. Only active services display to the public.',
    'services.enabledCount': 'Enabled',
    'services.activeBadge': '✓ Active',
    'services.disabledBadge': 'Disabled',

    // Service names & descriptions
    'service.emergency': '24/7 Emergency & Trauma',
    'service.emergencyDesc': 'Critical triage and emergency resuscitation response',
    'service.icu': 'ICU & Critical Care',
    'service.icuDesc': 'Advanced critical patient monitoring and ventilatory support',
    'service.opd': 'Outpatient Department (OPD)',
    'service.opdDesc': 'Specialist consultation chambers and clinic visits',
    'service.ambulance': 'ALS/BLS Ambulance Service',
    'service.ambulanceDesc': '24/7 GPS-tracked emergency medical transit',
    'service.pharmacy': '24/7 In-house Pharmacy',
    'service.pharmacyDesc': 'Emergency medicines and prescription consumables',
    'service.pathology': 'Diagnostic Pathology',
    'service.pathologyDesc': 'Automated blood, urine, microbiology and tissue pathology',
    'service.surgery': 'Modular Operation Theatre',
    'service.surgeryDesc': 'Advanced laparoscopic, orthopedic & general surgical suites',
    'service.bloodbank': 'Licensed Blood Bank',
    'service.bloodbankDesc': 'Whole blood, PRBC, FFP, and apheresis platelet storage',
    'service.radiology': 'Advanced Radiology',
    'service.radiologyDesc': 'Multi-slice CT, Digital X-Ray, Ultrasound & MRI diagnostics',

    // Save Bar
    'save.readyTitle': 'Ready to publish changes?',
    'save.readyDesc': 'Updates to medical staff, departments, and services will immediately reflect on the public hospital profile.',
    'save.staffServicesBtn': 'Save Staff & Services',
    'save.saving': 'Saving Changes...',

    // Public Hospital Profile / Details
    'hospDetail.about': 'About',
    'hospDetail.beds': 'Available / Total Beds',
    'hospDetail.doctors': 'Specialist Doctors',
    'hospDetail.accredited': 'Accredited',
    'hospDetail.directions': 'Get GPS Directions',
    'hospDetail.callHelpline': 'Call Helpline',
    'hospDetail.rateReview': 'Rate & Review Hospital',
    'hospDetail.staffTitle': 'Medical Staff & Clinical Workforce',
    'hospDetail.deptsTitle': 'Specialty Departments',
    'hospDetail.servicesTitle': 'Hospital Services',
    'hospDetail.reviewsTitle': 'Patient Reviews',
    'hospDetail.writeReview': 'Write Review',
    'hospDetail.open24Hours': 'Open 24 Hours',
    'hospDetail.back': 'Back to Hospitals',

    // Doctor Dashboard
    'doctor.welcome': 'Welcome back',
    'doctor.overview': 'Overview',
    'doctor.appointments': 'Appointments',
    'doctor.patients': 'Patient Directory',
    'doctor.schedule': 'Consultation Slots',
    'doctor.profile': 'Doctor Profile',
    'doctor.todayAppointments': "Today's Appointments",
    'doctor.pendingRequests': 'Pending Requests',
    'doctor.totalPatients': 'Total Patients',
    'doctor.consultationFee': 'Consultation Fee',
    'doctor.quickActions': 'Quick Actions',
    'doctor.newSchedule': 'Manage Schedule Slots',
    'doctor.editProfile': 'Update Credentials',

    // Patient Profile & Language Settings
    'settings.title': 'Language & Regional Preferences',
    'settings.desc': 'Choose your preferred language for the MediFind patient portal interface.',
    'settings.currentLang': 'Current Active Language',
    'settings.englishTitle': 'English',
    'settings.englishDesc': 'International English interface with standard medical terminology.',
    'settings.bengaliTitle': 'বাংলা (Bengali)',
    'settings.bengaliDesc': 'Full Bengali language interface with localized healthcare terms.',
    'settings.selected': 'Selected',
    'settings.selectBtn': 'Switch to',
    'settings.tabLanguage': 'Language & Region',
    'settings.tabAppearance': 'Theme & Display',
    'settings.tabNotifications': 'Notifications',
    'settings.tabAccount': 'Account & Security',
    'settings.regionTitle': 'Regional Format',
    'settings.regionDesc': 'Configure your locale, time zone and healthcare unit standards.',
    'settings.location': 'Location / Region',
    'settings.timezone': 'Timezone',
    'settings.dateFormat': 'Date Format',
    'settings.themeLight': 'Light Mode',
    'settings.themeDark': 'Dark Mode',
    'settings.notifAppts': 'Doctor Consultation Reminders',
    'settings.notifEmergency': 'Emergency & Bed Availability Alerts',
    'settings.notifTips': 'Health Tips & Preventative Care',
    'settings.notifEmail': 'Email & SMS Notifications',
    'settings.editProfile': 'Edit Profile & Location',
    'settings.accountSecurity': 'Account Security & Status',

    // Common Actions
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.edit': 'Edit',
    'common.delete': 'Delete',
    'common.close': 'Close',
    'common.loading': 'Loading...',
    'common.view': 'View Details',
    'common.bookAppointment': 'Book Appointment',
    'common.verified': 'Verified',
  },

  bn: {
    // Brand & Header
    'brand.name': 'মেডিফাইন্ড',
    'brand.tagline': 'সেবা খুঁজুন। সুস্থ থাকুন।',
    'brand.doctorPortal': 'ডাক্তার পোর্টাল',
    'brand.hospitalPortal': 'হাসপাতাল পোর্টাল',

    // Navigation
    'nav.home': 'হোম',
    'nav.doctors': 'ডাক্তার খুঁজুন',
    'nav.hospitals': 'হাসপাতাল ও শয্যা',
    'nav.appointments': 'আমার অ্যাপয়েন্টমেন্ট',
    'nav.profile': 'আমার প্রোফাইল',
    'nav.emergency': 'জরুরি সেবা',
    'nav.login': 'লগইন',
    'nav.register': 'রেজিস্টার',
    'nav.logout': 'লগআউট',
    'nav.dashboard': 'ড্যাশবোর্ড',
    'nav.language': 'ভাষা',
    'nav.settings': 'সেটিংস',

    // User Dashboard Hero
    'hero.title': 'সরাসরি খুঁজুন প্রত্যয়িত ডাক্তার ও হাসপাতালের জরুরি শয্যা',
    'hero.subtitle': 'অভিজ্ঞ বিশেষজ্ঞ ডাক্তারের অ্যাপয়েন্টমেন্ট বুক করুন, লাইভ আইসিইউ ও সাধারণ বেড প্রাপ্যতা যাচাই করুন এবং দ্রুত জিপিএস অ্যাম্বুলেন্স সহায়তা পান।',
    'hero.findDoctorBtn': 'অভিজ্ঞ ডাক্তার খুঁজুন',
    'hero.emergencyBedBtn': 'লাইভ বেড প্রাপ্যতা দেখুন',
    'hero.stat.hospitals': 'নিবন্ধিত হাসপাতাল',
    'hero.stat.doctors': 'বিশেষজ্ঞ চিকিৎসক',
    'hero.stat.beds': 'লাইভ হাসপাতাল বেড',
    'hero.stat.support': 'জরুরি সহায়তা',

    // Healthcare Search
    'search.placeholder': 'ডাক্তার, ক্লিনিক, হাসপাতাল, বিশেষজ্ঞ অনুসন্ধান করুন...',
    'search.locationPlaceholder': 'শহর, জেলা বা পিন কোড',
    'search.allSpecialties': 'সকল বিশেষজ্ঞ',
    'search.allCities': 'সকল শহর',
    'search.button': 'অনুসন্ধান করুন',

    // Hospital Dashboard Tabs
    'hosp.tab.overview': 'সারসংক্ষেপ ও অপারেশন সেন্টার',
    'hosp.tab.capacity': 'শয্যা ও জরুরি ধারণক্ষমতা',
    'hosp.tab.profile': 'হাসপাতাল প্রোফাইল ও অবস্থান',
    'hosp.tab.staffServices': 'চিকিৎসা কর্মী ও সেবাসমূহ',

    // Medical Staff & Services Manager
    'staff.sectionTitle': 'চিকিৎসা কর্মী ও ক্লিনিক্যাল দল',
    'staff.sectionDesc': 'পূর্ণকালীন চিকিৎসা ও স্বাস্থ্যসেবা কর্মীদের প্রকৃত সংখ্যা প্রদান করুন।',
    'staff.workforceTotal': 'মোট স্বাস্থ্যকর্মী',
    'staff.consultantDoctors': 'পরামর্শদাতা চিকিৎসক',
    'staff.consultantDoctorsDesc': 'বিশেষজ্ঞ চিকিৎসক ও সার্জন',
    'staff.registeredNurses': 'নিবন্ধিত নার্স',
    'staff.registeredNursesDesc': 'স্টাফ নার্স ও আইসিইউ বিশেষজ্ঞ',
    'staff.medicalSpecialists': 'মেডিকেল বিশেষজ্ঞ',
    'staff.medicalSpecialistsDesc': 'বিভাগীয় প্রধান ও সুপার স্পেশালিস্ট',
    'staff.paramedicalStaff': 'প্যারামেডিকেল কর্মী',
    'staff.paramedicalStaffDesc': 'ল্যাব টেকনিশিয়ান, রেডিওগ্রাফার ও ইএমটি',

    // Specialty Departments
    'depts.sectionTitle': 'বিশেষায়িত ক্লিনিক্যাল বিভাগসমূহ',
    'depts.sectionDesc': 'আপনার হাসপাতালে সক্রিয় বিশেষায়িত চিকিৎসা বিভাগসমূহ পরিচালনা করুন।',
    'depts.activeLabel': 'সক্রিয় বিভাগসমূহ',
    'depts.empty': 'কোনো বিশেষায়িত বিভাগের তথ্য নেই।',
    'depts.inputPlaceholder': 'নতুন বিভাগ লিখুন (যেমন: নেফ্রোলজি, প্লাস্টিক সার্জারি)...',
    'depts.addBtn': 'বিভাগ যোগ করুন',
    'depts.suggestionsLabel': 'দ্রুত পরামর্শ (ক্লিক করে যোগ করুন):',

    // Hospital Services
    'services.sectionTitle': 'হাসপাতাল সেবা ও চিকিৎসা সুবিধাসমূহ',
    'services.sectionDesc': 'বিশেষায়িত চিকিৎসা উইং সক্রিয় বা নিষ্ক্রিয় করুন। কেবল সক্রিয় সেবাই জনসমক্ষে প্রদর্শিত হবে।',
    'services.enabledCount': 'সক্রিয়',
    'services.activeBadge': '✓ সক্রিয়',
    'services.disabledBadge': 'নিষ্ক্রিয়',

    // Service names & descriptions
    'service.emergency': '২৪/৭ জরুরি ও ট্রমা সেবা',
    'service.emergencyDesc': 'জরুরি ট্রায়াজ ও প্রাথমিক জীবন রক্ষাকারী চিকিৎসা',
    'service.icu': 'আইসিইউ ও ক্রিটিক্যাল কেয়ার',
    'service.icuDesc': 'উন্নত পর্যবেক্ষণ ও কৃত্রিম শ্বাসযন্ত্র সহায়তা',
    'service.opd': 'বহির্বিভাগ (ওপিডি)',
    'service.opdDesc': 'বিশেষজ্ঞ চিকিৎসকের পরামর্শ চেম্বার',
    'service.ambulance': 'এএলএস/বিএলএস অ্যাম্বুলেন্স সেবা',
    'service.ambulanceDesc': '২৪/৭ জিপিএস ট্র্যাকিংযুক্ত মোবাইল অ্যাম্বুলেন্স',
    'service.pharmacy': '২৪/৭ নিজস্ব ফার্মেসি',
    'service.pharmacyDesc': 'জরুরি ওষুধ ও চিকিৎসা সামগ্রীর সরবরাহ',
    'service.pathology': 'ডায়াগনস্টিক প্যাথলজি',
    'service.pathologyDesc': 'রক্ত, প্রস্রাব ও বায়োপসি পরীক্ষা ব্যবস্থা',
    'service.surgery': 'মডুলার অপারেশন থিয়েটার',
    'service.surgeryDesc': 'উন্নত ল্যাপারোস্কোপিক ও সার্জিক্যাল সুবিধা',
    'service.bloodbank': 'লাইসেন্সপ্রাপ্ত ব্লাড ব্যাংক',
    'service.bloodbankDesc': 'রক্ত, পিআরবিসি, এফএফপি ও প্লাটিলেট সংরক্ষণাগার',
    'service.radiology': 'উন্নত রেডিওলজি ও ইমেজিং',
    'service.radiologyDesc': 'মাল্টি-স্লাইস সিটি, ডিজিটাল এক্স-রে ও আল্ট্রাসাউন্ড',

    // Save Bar
    'save.readyTitle': 'পরিবর্তন সংরক্ষণ করতে প্রস্তুত?',
    'save.readyDesc': 'চিকিৎসা কর্মী, বিভাগ ও সেবাসমূহ পাবলিক হাসপাতালে অবিলম্বে প্রদর্শিত হবে।',
    'save.staffServicesBtn': 'কর্মী ও সেবাসমূহ সংরক্ষণ করুন',
    'save.saving': 'সংরক্ষণ করা হচ্ছে...',

    // Public Hospital Profile / Details
    'hospDetail.about': 'হাসপাতাল সম্পর্কে',
    'hospDetail.beds': 'উপলব্ধ / মোট শয্যা',
    'hospDetail.doctors': 'বিশেষজ্ঞ চিকিৎসক',
    'hospDetail.accredited': 'স্বীকৃত প্রতিষ্ঠান',
    'hospDetail.directions': 'জিপিএস দিকনির্দেশনা পান',
    'hospDetail.callHelpline': 'হেল্পলাইনে কল করুন',
    'hospDetail.rateReview': 'রেটিং ও রিভিউ দিন',
    'hospDetail.staffTitle': 'চিকিৎসা কর্মী ও ক্লিনিক্যাল দল',
    'hospDetail.deptsTitle': 'বিশেষায়িত বিভাগসমূহ',
    'hospDetail.servicesTitle': 'হাসপাতাল সেবাসমূহ',
    'hospDetail.reviewsTitle': 'রোগীদের রিভিউ',
    'hospDetail.writeReview': 'রিভিউ লিখুন',
    'hospDetail.open24Hours': '২৪ ঘণ্টা খোলা',
    'hospDetail.back': 'হাসপাতাল তালিকায় ফিরে যান',

    // Doctor Dashboard
    'doctor.welcome': 'স্বাগতম',
    'doctor.overview': 'সারসংক্ষেপ',
    'doctor.appointments': 'অ্যাপয়েন্টমেন্ট',
    'doctor.patients': 'রোগীর তালিকা',
    'doctor.schedule': 'পরামর্শের সময়সূচি',
    'doctor.profile': 'ডাক্তার প্রোফাইল',
    'doctor.todayAppointments': 'আজকের অ্যাপয়েন্টমেন্ট',
    'doctor.pendingRequests': 'অপেক্ষমাণ অনুরোধ',
    'doctor.totalPatients': 'মোট রোগী',
    'doctor.consultationFee': 'পরামর্শ ফি',
    'doctor.quickActions': 'দ্রুত অ্যাকশন',
    'doctor.newSchedule': 'সময়সূচি স্লট নির্ধারণ',
    'doctor.editProfile': 'প্রোফাইল আপডেট',

    // Patient Profile & Language Settings
    'settings.title': 'ভাষা ও আঞ্চলিক পছন্দসমূহ',
    'settings.desc': 'মেডিফাইন্ড রোগী পোর্টাল ইন্টারফেসের জন্য আপনার পছন্দের ভাষা নির্বাচন করুন।',
    'settings.currentLang': 'বর্তমান সক্রিয় ভাষা',
    'settings.englishTitle': 'English (ইংরেজি)',
    'settings.englishDesc': 'আন্তর্জাতিক চিকিৎসা পরিভাষাযুক্ত মানসম্মত ইংরেজি ইন্টারফেস।',
    'settings.bengaliTitle': 'বাংলা (Bengali)',
    'settings.bengaliDesc': 'সম্পূর্ণ বাংলা ভাষা ইন্টারফেস ও স্থানীয় স্বাস্থ্যসেবা সহায়তা।',
    'settings.selected': 'নির্বাচিত',
    'settings.selectBtn': 'নির্বাচন করুন',
    'settings.tabLanguage': 'ভাষা ও অঞ্চল',
    'settings.tabAppearance': 'থিম ও প্রদর্শন',
    'settings.tabNotifications': 'বিজ্ঞপ্তি ও যোগাযোগ',
    'settings.tabAccount': 'অ্যাকাউন্ট ও নিরাপত্তা',
    'settings.regionTitle': 'আঞ্চলিক বিন্যাস ও অবস্থান',
    'settings.regionDesc': 'আপনার অবস্থান, সময় অঞ্চল ও স্বাস্থ্যসেবার মানদণ্ড নির্ধারণ করুন।',
    'settings.location': 'অবস্থান / অঞ্চল',
    'settings.timezone': 'সময় অঞ্চল',
    'settings.dateFormat': 'তারিখের বিন্যাস',
    'settings.themeLight': 'লাইট মোড',
    'settings.themeDark': 'ডার্ক মোড',
    'settings.notifAppts': 'ডাক্তার পরামর্শের রিমাইন্ডার ও আপডেট',
    'settings.notifEmergency': 'জরুরি বেড ও ট্রমা সতর্কতা',
    'settings.notifTips': 'দৈনন্দিন স্বাস্থ্য পরামর্শ ও অনুস্মারক',
    'settings.notifEmail': 'ইমেইল ও এসএমএস নোটিফিকেশন',
    'settings.editProfile': 'প্রোফাইল ও ঠিকানা সম্পাদন করুন',
    'settings.accountSecurity': 'অ্যাকাউন্টের নিরাপত্তা ও স্থিতি',

    // Common Actions
    'common.save': 'সংরক্ষণ',
    'common.cancel': 'বাতিল',
    'common.edit': 'সম্পাদনা',
    'common.delete': 'মুছুন',
    'common.close': 'বন্ধ করুন',
    'common.loading': 'লোড হচ্ছে...',
    'common.view': 'বিস্তারিত দেখুন',
    'common.bookAppointment': 'অ্যাপয়েন্টমেন্ট বুক করুন',
    'common.verified': 'যাচাইকৃত',
  },
};

const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const [language, setLanguageState] = useState(() => {
    return localStorage.getItem('medifind_lang') || 'en';
  });

  const setLanguage = useCallback((lang) => {
    const validLang = lang === 'bn' ? 'bn' : 'en';
    setLanguageState(validLang);
    localStorage.setItem('medifind_lang', validLang);
    document.documentElement.lang = validLang;
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguage(language === 'en' ? 'bn' : 'en');
  }, [language, setLanguage]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  // Translation helper function
  const t = useCallback(
    (key, fallback = '') => {
      const currentDict = TRANSLATIONS[language] || TRANSLATIONS.en;
      if (currentDict && currentDict[key] !== undefined) {
        return currentDict[key];
      }
      // Fallback to English dictionary if missing in Bengali
      if (TRANSLATIONS.en && TRANSLATIONS.en[key] !== undefined) {
        return TRANSLATIONS.en[key];
      }
      return fallback || key;
    },
    [language]
  );

  // Bengali number converter helper (14 -> ১৪)
  const formatNumber = useCallback(
    (num) => {
      if (num === null || num === undefined) return '';
      if (language !== 'bn') return String(num);
      const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
      return String(num).replace(/[0-9]/g, (d) => bnDigits[Number(d)]);
    },
    [language]
  );

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      toggleLanguage,
      isBengali: language === 'bn',
      isEnglish: language === 'en',
      t,
      formatNumber,
    }),
    [language, setLanguage, toggleLanguage, t, formatNumber]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

export default LanguageContext;
