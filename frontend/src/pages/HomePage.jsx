import { Suspense, lazy, useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { useLanguage } from '../contexts/LanguageContext';
import { t } from '../utils/translations';

const ChatBot = lazy(() => import('../components/ChatBot'));

// Typewriter effect component
const TypewriterText = ({ phrases }) => {
  const [currentPhrase, setCurrentPhrase] = useState(0);
  const [displayed, setDisplayed] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const phrase = phrases[currentPhrase];
    let timeout;
    if (!isDeleting && displayed.length < phrase.length) {
      timeout = setTimeout(() => setDisplayed(phrase.slice(0, displayed.length + 1)), 55);
    } else if (!isDeleting && displayed.length === phrase.length) {
      timeout = setTimeout(() => setIsDeleting(true), 2000);
    } else if (isDeleting && displayed.length > 0) {
      timeout = setTimeout(() => setDisplayed(displayed.slice(0, -1)), 30);
    } else if (isDeleting && displayed.length === 0) {
      setIsDeleting(false);
      setCurrentPhrase((prev) => (prev + 1) % phrases.length);
    }
    return () => clearTimeout(timeout);
  }, [displayed, isDeleting, currentPhrase, phrases]);

  return (
    <span className="text-emerald-400">
      {displayed}
      <span className="animate-pulse">|</span>
    </span>
  );
};

// Animated counter component
const AnimatedCounter = ({ end, suffix = '', prefix = '', duration = 2000 }) => {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setIsVisible(true); },
      { threshold: 0.3 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return;
    let start = 0;
    const increment = end / (duration / 16);
    const timer = setInterval(() => {
      start += increment;
      if (start >= end) {
        setCount(end);
        clearInterval(timer);
      } else {
        setCount(Math.floor(start));
      }
    }, 16);
    return () => clearInterval(timer);
  }, [isVisible, end, duration]);

  return (
    <span ref={ref}>
      {prefix}{count.toLocaleString()}{suffix}
    </span>
  );
};

// FAQ Accordion Component
const FAQSection = ({ language }) => {
  const [openIndex, setOpenIndex] = useState(null);

  const faqs = language === 'en' ? [
    {
      q: 'Who can use ResQ?',
      a: 'Anyone! Vehicle owners register to get their QR code. Bystanders can scan a QR code at any accident scene without even having an account — no login needed to help someone.',
    },
    {
      q: 'Is my medical data safe?',
      a: 'Absolutely. Your medical profile is encrypted end-to-end. It is only accessible via an authenticated QR scan during an active emergency. We never share data with third parties.',
    },
    {
      q: 'What happens when someone scans my QR code?',
      a: 'They see your blood type, allergies, medications, and emergency contacts. They can then trigger an alert, capture scene photos, and record a voice note — all sent instantly to the authority dashboard.',
    },
    {
      q: 'Does it work without internet?',
      a: 'The QR scan requires internet to fetch the medical profile. However, emergency contact numbers are displayed immediately so bystanders can call family directly even with limited connectivity.',
    },
    {
      q: 'How do authorities receive the alert?',
      a: 'Authorities have a dedicated dashboard with a live map. When an alert is triggered, they receive a real-time push notification (with siren sound) via WebSocket — the incident appears as a pin on the map with full details.',
    },
  ] : [
    {
      q: 'ResQ कोण वापरू शकतो?',
      a: 'कोणीही! वाहन मालक QR कोड मिळवण्यासाठी नोंदणी करतात. अपघात स्थळावरील कोणीही खाते न बनवता QR स्कॅन करू शकतो.',
    },
    {
      q: 'माझा वैद्यकीय डेटा सुरक्षित आहे का?',
      a: 'हो, तुमचा डेटा एंड-टू-एंड एन्क्रिप्टेड आहे. फक्त आणीबाणीच्या QR स्कॅनद्वारेच प्रवेश मिळतो.',
    },
    {
      q: 'QR स्कॅन केल्यावर काय होते?',
      a: 'रक्तगट, ॲलर्जी, औषधे आणि इमर्जन्सी संपर्क दिसतात. नंतर अलर्ट ट्रिगर करता येतो आणि फोटो/व्हॉइस नोट पाठवता येतो.',
    },
    {
      q: 'इंटरनेटशिवाय काम करते का?',
      a: 'QR स्कॅनसाठी इंटरनेट लागते. मात्र इमर्जन्सी संपर्क नंबर लगेच दिसतात.',
    },
    {
      q: 'अधिकाऱ्यांना अलर्ट कसा मिळतो?',
      a: 'WebSocket द्वारे रिअल-टाइम पुश नोटिफिकेशन मिळते. लाइव्ह मॅपवर अपघाताचे पूर्ण तपशील दिसतात.',
    },
  ];

  return (
    <section className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24">
      <div className="text-center mb-10 animate-fade-in-up">
        <div className="inline-flex items-center gap-2 bg-violet-500/10 border border-violet-500/20 rounded-full px-4 py-2 mb-4">
          <span className="text-violet-400 text-sm font-semibold">
            {language === 'en' ? '❓ FREQUENTLY ASKED' : '❓ वारंवार विचारले जाते'}
          </span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-3">
          {language === 'en' ? 'Got Questions? We Have Answers.' : 'प्रश्न आहेत? उत्तरे येथे आहेत.'}
        </h2>
        <p className="text-gray-500 max-w-xl mx-auto text-sm">
          {language === 'en' ? 'Everything you need to know about ResQ.' : 'ResQ बद्दल सर्व काही जाणून घ्या.'}
        </p>
      </div>

      <div className="space-y-3">
        {faqs.map((faq, i) => (
          <div
            key={i}
            className="glass-dark border border-white/5 rounded-2xl overflow-hidden animate-fade-in-up"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <button
              onClick={() => setOpenIndex(openIndex === i ? null : i)}
              className="w-full flex items-center justify-between px-6 py-4 text-left group"
            >
              <span className="text-white font-semibold text-sm sm:text-base pr-4">{faq.q}</span>
              <span className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center border transition-all duration-300 ${openIndex === i ? 'bg-emerald-500/20 border-emerald-500/40 rotate-45' : 'border-white/10 group-hover:border-emerald-500/30'}`}>
                <svg className={`w-4 h-4 transition-colors duration-300 ${openIndex === i ? 'text-emerald-400' : 'text-gray-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </span>
            </button>
            <div className={`overflow-hidden transition-all duration-400 ease-in-out ${openIndex === i ? 'max-h-60 opacity-100' : 'max-h-0 opacity-0'}`}>
              <p className="px-6 pb-5 text-gray-400 text-sm leading-relaxed border-t border-white/5 pt-3">
                {faq.a}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

const HomePage = () => {
  const { language } = useLanguage();

  const howItWorks = [
    {
      step: 1,
      icon: (
        <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
        </svg>
      ),
      title: language === 'en' ? 'Register & Create Profile' : 'नोंदणी आणि प्रोफाइल तयार करा',
      description: language === 'en'
        ? 'Sign up and fill in your medical details, blood type, allergies, and emergency contacts.'
        : 'साइन अप करा आणि वैद्यकीय तपशील, रक्तगट, ॲलर्जी आणि इमर्जन्सी संपर्क भरा.',
      gradient: 'from-emerald-500 to-green-600',
    },
    {
      step: 2,
      icon: (
        <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
        </svg>
      ),
      title: language === 'en' ? 'Get Your QR Code' : 'तुमचा QR कोड मिळवा',
      description: language === 'en'
        ? 'Generate a unique QR code linked to your medical profile. Stick it on your vehicle for instant access.'
        : 'तुमच्या वैद्यकीय प्रोफाइलशी जोडलेला अद्वितीय QR कोड तयार करा.',
      gradient: 'from-amber-500 to-orange-500',
    },
    {
      step: 3,
      icon: (
        <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      title: language === 'en' ? 'Scan & Capture Scene' : 'स्कॅन आणि सीन कॅप्चर करा',
      description: language === 'en'
        ? 'In an accident, anyone scans the QR code. They can capture photos, voice notes & GPS location.'
        : 'अपघातात, कोणीही QR कोड स्कॅन करतो. फोटो, व्हॉइस नोट्स आणि GPS स्थान कॅप्चर करता येते.',
      gradient: 'from-violet-500 to-purple-600',
    },
    {
      step: 4,
      icon: (
        <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
      ),
      title: language === 'en' ? 'Instant Alert to All' : 'सर्वांना तात्काळ अलर्ट',
      description: language === 'en'
        ? 'Authorities, hospitals & family members get instant notifications with full incident details and AI severity analysis.'
        : 'अधिकारी, हॉस्पिटल आणि कुटुंबातील सदस्यांना तात्काळ सूचना मिळतात.',
      gradient: 'from-red-500 to-rose-600',
    },
  ];

  const testimonials = [
    {
      quote: language === 'en'
        ? '"ResQ helped save precious time during a road accident near my area. The QR code gave responders instant access to the victim\'s medical info."'
        : '"ResQ ने माझ्या परिसरातील रस्ते अपघातात मौल्यवान वेळ वाचवण्यास मदत केली."',
      name: 'Priya S.',
      role: language === 'en' ? 'First Responder' : 'प्रथम प्रतिसादकर्ता',
    },
    {
      quote: language === 'en'
        ? '"As a parent, knowing my family\'s medical details are just a scan away during emergencies gives me incredible peace of mind."'
        : '"एक पालक म्हणून, इमर्जन्सीमध्ये माझ्या कुटुंबाची वैद्यकीय माहिती फक्त एक स्कॅन दूर आहे."',
      name: 'Rajesh K.',
      role: language === 'en' ? 'ResQ User' : 'ResQ वापरकर्ता',
    },
    {
      quote: language === 'en'
        ? '"The authority dashboard with live map tracking has revolutionized how we handle accident responses in our district."'
        : '"लाइव्ह मॅप ट्रॅकिंगसह अथॉरिटी डॅशबोर्डने आमच्या जिल्ह्यात अपघात प्रतिसाद हाताळण्याच्या पद्धतीत क्रांती केली आहे."',
      name: 'Inspector Deshmukh',
      role: language === 'en' ? 'Traffic Police' : 'वाहतूक पोलीस',
    },
  ];

  return (
    <div className="min-h-screen bg-animated-gradient text-white relative overflow-hidden">

      {/* ============================
          HERO SECTION — Video Background
          ============================ */}
      <section id="home" className="relative min-h-[100vh] flex flex-col -mt-16">
        {/* Video Background */}
        <div className="absolute inset-0 z-0">
          <video
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover"
            poster="/assets/hero-image.png"
          >
            <source src="/assets/hero-video.mp4" type="video/mp4" />
          </video>
          {/* Dark overlay for readability */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/50 to-[#0F1117]" />
        </div>



        {/* Hero Content */}
        <div className="relative z-10 flex-1 flex items-center">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20 w-full">
            <div className="grid lg:grid-cols-2 gap-10 items-center">
              {/* Left: Text */}
              <div>
                {/* Badge */}
                <div className="animate-fade-in-up inline-flex items-center gap-2 bg-emerald-500/15 border border-emerald-500/25 rounded-full px-4 py-2 mb-6 backdrop-blur-md">
                  <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                  <span className="text-xs sm:text-sm text-emerald-300 font-medium tracking-wide">
                    {language === 'en' ? 'ACTIVE & PROTECTING LIVES' : 'सक्रिय आणि जीवन रक्षण'}
                  </span>
                </div>

                {/* Title */}
                <h1 className="animate-fade-in-up delay-100 text-3xl sm:text-5xl lg:text-6xl font-extrabold leading-tight mb-4 sm:mb-6 tracking-tight">
                  <span className="text-gradient-emerald">{t('appTitle', language)}</span>
                </h1>

                {/* Subtitle with Typewriter */}
                <p className="animate-fade-in-up delay-200 text-base sm:text-xl text-gray-300 mb-3 max-w-lg leading-relaxed">
                  {language === 'en'
                    ? 'Every second counts in a road accident. Our AI-powered platform ensures instant emergency response.'
                    : 'रस्ते अपघातात प्रत्येक सेकंद महत्त्वाचा आहे.'}
                </p>
                <p className="animate-fade-in-up delay-300 text-base sm:text-lg mb-8 max-w-lg font-medium min-h-[2rem]">
                  <TypewriterText phrases={language === 'en' ? [
                    'Saves lives in road accidents ⚡',
                    'Alerts authorities in under 30 seconds 🚨',
                    'AI-powered accident severity detection 🤖',
                    'Instant QR medical profile access 🏥',
                  ] : [
                    'रस्ते अपघातात जीव वाचवतो ⚡',
                    '३० सेकंदात अधिकाऱ्यांना अलर्ट 🚨',
                    'AI तीव्रता शोधन 🤖',
                  ]} />
                </p>

                {/* CTA Buttons */}
                <div className="animate-fade-in-up delay-300 flex flex-col sm:flex-row gap-4">
                  <Link
                    to="/register"
                    className="group relative inline-flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-emerald-500 text-white px-8 py-4 rounded-2xl font-bold text-lg shadow-xl shadow-emerald-600/25 hover:shadow-emerald-600/40 hover:scale-105 transition-all duration-300"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                    </svg>
                    {t('register', language)}
                  </Link>
                  <Link
                    to="/login"
                    className="group inline-flex items-center justify-center gap-2 bg-white/10 border border-white/20 text-white px-8 py-4 rounded-2xl font-bold text-lg hover:bg-white/15 hover:border-emerald-500/30 hover:scale-105 transition-all duration-300 backdrop-blur-sm"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                    </svg>
                    {t('login', language)}
                  </Link>
                </div>
              </div>

              {/* Right: Hero Image */}
              <div className="animate-fade-in-up delay-400 hidden lg:block">
                <div className="relative">
                  <div className="absolute inset-0 bg-emerald-500/10 rounded-3xl blur-3xl" />
                  <img
                    src="/assets/hero-image.png"
                    alt="ResQ Road Safety"
                    className="relative rounded-3xl shadow-2xl shadow-black/30 border border-white/10 w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================
          ROAD ACCIDENT IMPACT STATS
          ============================ */}
      <section id="about" className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
        <div className="text-center mb-10 animate-fade-in-up">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-3">
            {language === 'en' ? "Why Road Safety Matters" : "रस्ता सुरक्षा का महत्त्वाची आहे"}
          </h2>
          <p className="text-gray-500 max-w-xl mx-auto">
            {language === 'en'
              ? "India faces a road safety crisis. Our technology aims to reduce response times and save lives."
              : "भारताला रस्ता सुरक्षेचे संकट आहे. आमचे तंत्रज्ञान प्रतिसाद वेळ कमी करण्याचे आणि जीव वाचवण्याचे उद्दिष्ट ठेवते."}
          </p>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {[
            {
              value: 150000, suffix: '+', label: language === 'en' ? 'Lives Lost Annually' : 'वार्षिक मृत्यू',
              sublabel: language === 'en' ? 'on Indian roads' : 'भारतीय रस्त्यांवर',
              icon: '💔', gradient: 'from-red-500/15 to-rose-500/15', border: 'border-red-500/20', textColor: 'text-red-400'
            },
            {
              value: 500, suffix: '+', label: language === 'en' ? 'Daily Accidents' : 'दैनिक अपघात',
              sublabel: language === 'en' ? 'reported across India' : 'भारतभर नोंदवले',
              icon: '🚗', gradient: 'from-amber-500/15 to-orange-500/15', border: 'border-amber-500/20', textColor: 'text-amber-400'
            },
            {
              value: 30, suffix: 's', prefix: '<', label: language === 'en' ? 'Alert Response' : 'अलर्ट प्रतिसाद',
              sublabel: language === 'en' ? 'with ResQ platform' : 'ResQ प्लॅटफॉर्मसह',
              icon: '⚡', gradient: 'from-emerald-500/15 to-green-500/15', border: 'border-emerald-500/20', textColor: 'text-emerald-400'
            },
            {
              value: 100, suffix: '%', label: language === 'en' ? 'AI Powered' : 'AI संचालित',
              sublabel: language === 'en' ? 'severity detection' : 'तीव्रता शोधन',
              icon: '🤖', gradient: 'from-violet-500/15 to-purple-500/15', border: 'border-violet-500/20', textColor: 'text-violet-400'
            }
          ].map((stat, i) => (
            <div key={i} className={`animate-fade-in-up delay-${(i + 3) * 100} bg-gradient-to-br ${stat.gradient} ${stat.border} border rounded-3xl p-5 sm:p-6 text-center card-hover`}>
              <span className="text-3xl mb-3 block">{stat.icon}</span>
              <p className={`text-2xl sm:text-3xl font-extrabold ${stat.textColor} mb-1`}>
                <AnimatedCounter end={stat.value} suffix={stat.suffix} prefix={stat.prefix || ''} />
              </p>
              <p className="text-sm font-semibold text-white">{stat.label}</p>
              <p className="text-xs text-gray-500 mt-1">{stat.sublabel}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ============================
          FEATURES GRID
          ============================ */}
      <section id="features" className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24">
        <div className="text-center mb-10 animate-fade-in-up">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-3">
            {language === 'en' ? 'Powerful Features' : 'शक्तिशाली वैशिष्ट्ये'}
          </h2>
          <p className="text-gray-500 max-w-xl mx-auto">
            {language === 'en' ? 'Built for emergencies, designed for speed.' : 'आणीबाणीसाठी तयार, वेगासाठी डिझाइन केलेले.'}
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <div className="animate-fade-in-up delay-300 glass-dark rounded-3xl p-6 card-hover group">
            <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-green-500 rounded-xl flex items-center justify-center mb-4 shadow-lg shadow-emerald-500/20 group-hover:shadow-emerald-500/40 transition-shadow">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
              </svg>
            </div>
            <h3 className="text-white font-bold text-lg mb-2">{language === 'en' ? 'QR Emergency Profile' : 'QR इमर्जन्सी प्रोफाइल'}</h3>
            <p className="text-gray-400 text-sm leading-relaxed">
              {language === 'en' ? 'Generate a QR code linked to your medical profile. Responders scan it for instant access to critical information.' : 'तुमच्या वैद्यकीय प्रोफाइलशी जोडलेला QR कोड तयार करा.'}
            </p>
          </div>

          <div className="animate-fade-in-up delay-400 glass-dark rounded-3xl p-6 card-hover group">
            <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl flex items-center justify-center mb-4 shadow-lg shadow-amber-500/20 group-hover:shadow-amber-500/40 transition-shadow">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <h3 className="text-white font-bold text-lg mb-2">{language === 'en' ? 'Photo & Voice Reports' : 'फोटो आणि व्हॉइस रिपोर्ट'}</h3>
            <p className="text-gray-400 text-sm leading-relaxed">
              {language === 'en' ? 'Capture scene photos and voice notes with GPS. AI-powered severity analysis for faster response prioritization.' : 'GPS सह सीन फोटो आणि व्हॉइस नोट्स कॅप्चर करा.'}
            </p>
          </div>

          <div className="animate-fade-in-up delay-500 glass-dark rounded-3xl p-6 card-hover group sm:col-span-2 lg:col-span-1">
            <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-rose-600 rounded-xl flex items-center justify-center mb-4 shadow-lg shadow-red-500/20 group-hover:shadow-red-500/40 transition-shadow">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
            </div>
            <h3 className="text-white font-bold text-lg mb-2">{language === 'en' ? 'Real-time Authority Alerts' : 'रिअल-टाइम अथॉरिटी अलर्ट'}</h3>
            <p className="text-gray-400 text-sm leading-relaxed">
              {language === 'en' ? 'Instant alerts to nearby authorities with live map tracking. Dispatch units efficiently with full incident details.' : 'लाइव्ह मॅप ट्रॅकिंगसह जवळच्या अधिकाऱ्यांना तात्काळ अलर्ट.'}
            </p>
          </div>
        </div>
      </section>

      {/* ============================
          HOW IT WORKS — Visual Step-by-Step
          ============================ */}
      <section id="how-it-works" className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24">
        <div className="text-center mb-14 animate-fade-in-up">
          <div className="inline-flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 rounded-full px-4 py-2 mb-4">
            <span className="text-amber-400 text-sm font-semibold">
              {language === 'en' ? '📋 HOW IT WORKS' : '📋 हे कसे काम करते'}
            </span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white mb-3">
            {language === 'en' ? 'From QR Scan to Rescue in Seconds' : 'QR स्कॅन ते बचाव काही सेकंदात'}
          </h2>
          <p className="text-gray-500 max-w-xl mx-auto">
            {language === 'en'
              ? 'A seamless 5-step emergency response flow that saves lives.'
              : 'एक अखंड ५-स्टेप आणीबाणी प्रतिसाद प्रवाह जो जीव वाचवतो.'}
          </p>
        </div>

        {/* 5-Step Visual Timeline */}
        <div className="relative">
          {/* Connecting line (desktop) */}
          <div className="hidden lg:block absolute top-24 left-[10%] right-[10%] h-0.5 bg-gradient-to-r from-emerald-500/30 via-amber-500/30 to-red-500/30" />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 lg:gap-4">
            {/* Step 1 */}
            <div className="animate-fade-in-up delay-100 group">
              <div className="relative glass-dark rounded-2xl p-5 border border-emerald-500/10 hover:border-emerald-500/30 transition-all duration-500 h-full">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20 group-hover:scale-110 transition-transform duration-300">
                    <span className="text-xl">📱</span>
                  </div>
                  <div className="w-7 h-7 bg-emerald-500/20 border border-emerald-500/30 rounded-full flex items-center justify-center">
                    <span className="text-xs font-bold text-emerald-400">1</span>
                  </div>
                </div>
                <h3 className="text-white font-bold text-sm mb-2">QR Scan → Emergency Page</h3>
                <p className="text-gray-500 text-xs leading-relaxed">
                  A bystander scans the QR sticker on the vehicle. This opens the Emergency Page showing the victim's medical info (blood type, allergies, medications) and emergency contacts.
                </p>
              </div>
            </div>

            {/* Step 2 */}
            <div className="animate-fade-in-up delay-200 group">
              <div className="relative glass-dark rounded-2xl p-5 border border-red-500/10 hover:border-red-500/30 transition-all duration-500 h-full">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-rose-600 rounded-xl flex items-center justify-center shadow-lg shadow-red-500/20 group-hover:scale-110 transition-transform duration-300">
                    <span className="text-xl">🚨</span>
                  </div>
                  <div className="w-7 h-7 bg-red-500/20 border border-red-500/30 rounded-full flex items-center justify-center">
                    <span className="text-xs font-bold text-red-400">2</span>
                  </div>
                </div>
                <h3 className="text-white font-bold text-sm mb-2">Alert Triggered + SMS Sent</h3>
                <p className="text-gray-500 text-xs leading-relaxed">
                  The bystander taps "Trigger Emergency Alert." The system grabs their GPS location, sends SMS to all emergency contacts, and creates a live alert on the authority dashboard.
                </p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="animate-fade-in-up delay-300 group">
              <div className="relative glass-dark rounded-2xl p-5 border border-blue-500/10 hover:border-blue-500/30 transition-all duration-500 h-full">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20 group-hover:scale-110 transition-transform duration-300">
                    <span className="text-xl">📸</span>
                  </div>
                  <div className="w-7 h-7 bg-blue-500/20 border border-blue-500/30 rounded-full flex items-center justify-center">
                    <span className="text-xs font-bold text-blue-400">3</span>
                  </div>
                </div>
                <h3 className="text-white font-bold text-sm mb-2">Optional Report Submission</h3>
                <p className="text-gray-500 text-xs leading-relaxed">
                  The bystander can optionally capture a photo of the scene, record a voice note, and enter the number of injured people. This data is submitted as an incident report.
                </p>
              </div>
            </div>

            {/* Step 4 */}
            <div className="animate-fade-in-up delay-400 group">
              <div className="relative glass-dark rounded-2xl p-5 border border-amber-500/10 hover:border-amber-500/30 transition-all duration-500 h-full">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl flex items-center justify-center shadow-lg shadow-amber-500/20 group-hover:scale-110 transition-transform duration-300">
                    <span className="text-xl">⚡</span>
                  </div>
                  <div className="w-7 h-7 bg-amber-500/20 border border-amber-500/30 rounded-full flex items-center justify-center">
                    <span className="text-xs font-bold text-amber-400">4</span>
                  </div>
                </div>
                <h3 className="text-white font-bold text-sm mb-2">Authority Gets Instant Alert</h3>
                <p className="text-gray-500 text-xs leading-relaxed">
                  The authority dashboard receives a real-time push notification (siren sound + red toast) via WebSocket. The alert appears on the live map with a heatmap showing accident-prone zones.
                </p>
              </div>
            </div>

            {/* Step 5 */}
            <div className="animate-fade-in-up delay-500 group">
              <div className="relative glass-dark rounded-2xl p-5 border border-teal-500/10 hover:border-teal-500/30 transition-all duration-500 h-full">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-teal-500 to-cyan-600 rounded-xl flex items-center justify-center shadow-lg shadow-teal-500/20 group-hover:scale-110 transition-transform duration-300">
                    <span className="text-xl">🚑</span>
                  </div>
                  <div className="w-7 h-7 bg-teal-500/20 border border-teal-500/30 rounded-full flex items-center justify-center">
                    <span className="text-xs font-bold text-teal-400">5</span>
                  </div>
                </div>
                <h3 className="text-white font-bold text-sm mb-2">Dispatch → Resolve</h3>
                <p className="text-gray-500 text-xs leading-relaxed">
                  The authority views full details (photo, voice note, victim info, GPS), dispatches an ambulance, and marks it resolved. All status changes are tracked with timestamps.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================
          TESTIMONIALS — with Image
          ============================ */}
      <section className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24">
        <div className="text-center mb-10 animate-fade-in-up">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-3">
            {language === 'en' ? 'Trusted by Many' : 'अनेकांचा विश्वास'}
          </h2>
          <p className="text-gray-500 max-w-xl mx-auto">
            {language === 'en' ? 'See what our users and authorities say about ResQ.' : 'ResQ बद्दल आमचे वापरकर्ते आणि अधिकारी काय म्हणतात ते पहा.'}
          </p>
        </div>

        <div className="grid lg:grid-cols-5 gap-6 items-center">
          {/* Testimonial Image */}
          <div className="lg:col-span-2 animate-fade-in-up delay-100">
            <div className="relative">
              <div className="absolute inset-0 bg-amber-500/5 rounded-3xl blur-3xl" />
              <img
                src="/assets/testimonial.png"
                alt="ResQ Users"
                className="relative rounded-3xl shadow-2xl shadow-black/20 border border-white/10 w-full object-cover"
              />
            </div>
          </div>

          {/* Testimonial Cards */}
          <div className="lg:col-span-3 space-y-4">
            {testimonials.map((t, i) => (
              <div key={i} className={`animate-fade-in-up delay-${(i + 3) * 100} glass-dark rounded-2xl p-5 card-hover`}>
                <div className="flex gap-4">
                  <div className="flex-shrink-0">
                    <svg className="w-6 h-6 text-emerald-500/40 mt-1" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-gray-300 text-sm leading-relaxed mb-3 italic">{t.quote}</p>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-green-600 rounded-full flex items-center justify-center">
                        <span className="text-white font-bold text-xs">{t.name[0]}</span>
                      </div>
                      <div>
                        <p className="text-white font-semibold text-sm">{t.name}</p>
                        <p className="text-gray-500 text-xs">{t.role}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============================
          SAFETY & PRIVACY — with Image
          ============================ */}
      <section id="solutions" className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24">
        <div className="glass-dark rounded-3xl p-8 sm:p-12 animate-fade-in-up overflow-hidden relative">
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-[80px]" />
          <div className="relative z-10 grid md:grid-cols-2 gap-8 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-4 py-2 mb-4">
                <span className="text-emerald-400 text-sm font-semibold">
                  {language === 'en' ? '🛡️ YOUR SAFETY' : '🛡️ तुमची सुरक्षा'}
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-4">
                {language === 'en' ? 'Your Safety, Our Priority' : 'तुमची सुरक्षा, आमचे प्राधान्य'}
              </h2>
              <p className="text-gray-400 leading-relaxed mb-6">
                {language === 'en'
                  ? 'Your medical data is encrypted and accessed only during emergencies through authenticated QR scans. We never share your information with third parties.'
                  : 'तुमचा वैद्यकीय डेटा एन्क्रिप्ट केलेला आहे आणि फक्त आणीबाणीच्या वेळी प्रमाणित QR स्कॅनद्वारे ॲक्सेस केला जातो.'}
              </p>
              <div className="space-y-3">
                {[
                  language === 'en' ? 'End-to-end encrypted medical profiles' : 'एंड-टू-एंड एन्क्रिप्टेड वैद्यकीय प्रोफाइल',
                  language === 'en' ? 'QR access only during emergencies' : 'फक्त आणीबाणीत QR ॲक्सेस',
                  language === 'en' ? 'GDPR compliant data handling' : 'GDPR अनुपालक डेटा हाताळणी',
                  language === 'en' ? 'No third-party data sharing' : 'तृतीय-पक्ष डेटा शेअरिंग नाही',
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-5 h-5 bg-emerald-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                      <svg className="w-3 h-3 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <span className="text-gray-300 text-sm">{item}</span>
                  </div>
                ))}
              </div>
            </div>
            {/* Safety Image */}
            <div className="flex justify-center">
              <div className="relative">
                <div className="absolute inset-0 bg-emerald-500/5 rounded-3xl blur-3xl" />
                <img
                  src="/assets/safety-privacy.png"
                  alt="Safety and Privacy"
                  className="relative rounded-3xl shadow-2xl shadow-black/20 border border-white/10 w-full max-w-sm object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================
          QUICK STATS BAR
          ============================ */}
      <section className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24">
        <div className="glass-dark rounded-3xl p-8 sm:p-12 animate-fade-in-up">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 text-center">
            <div>
              <p className="text-3xl sm:text-4xl font-extrabold text-gradient-emerald mb-1">24/7</p>
              <p className="text-sm text-gray-500">{language === 'en' ? 'Emergency Coverage' : 'इमर्जन्सी कव्हरेज'}</p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-extrabold text-gradient-amber mb-1">&lt;30s</p>
              <p className="text-sm text-gray-500">{language === 'en' ? 'Alert Response' : 'अलर्ट प्रतिसाद'}</p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-extrabold text-gradient-emerald mb-1">AI</p>
              <p className="text-sm text-gray-500">{language === 'en' ? 'Severity Detection' : 'तीव्रता शोधन'}</p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-extrabold text-gradient-amber mb-1">GPS</p>
              <p className="text-sm text-gray-500">{language === 'en' ? 'Precision Tracking' : 'अचूक ट्रॅकिंग'}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ============================
          FAQ ACCORDION SECTION
          ============================ */}
      <FAQSection language={language} />

      {/* ============================
          FOOTER
          ============================ */}
      <footer className="relative z-10 border-t border-white/5 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-gray-600">{language === 'en' ? '© 2026 ResQ — Road Safety Platform' : '© 2026 ResQ — रोड सेफ्टी प्लॅटफॉर्म'}</p>
          <div className="flex items-center gap-4">
            <Link to="/authority/login" className="text-sm text-gray-500 hover:text-emerald-400 transition-colors">
              {language === 'en' ? 'Authority Login' : 'अथॉरिटी लॉगिन'}
            </Link>
          </div>
        </div>
      </footer>

      {/* ChatBot */}
      <Suspense fallback={null}>
        <ChatBot />
      </Suspense>
    </div>
  );
};

export default HomePage;
