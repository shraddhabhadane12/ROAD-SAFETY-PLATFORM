import React, { useState, useEffect } from 'react';
import { Share2, Download, Printer, X, Menu, Globe, ChevronRight, Phone, AlertTriangle } from 'lucide-react';

const FirstAidManualPage = () => {
    const [activeLang, setActiveLang] = useState('en');
    const [selectedManual, setSelectedManual] = useState(null);
    const [manualContent, setManualContent] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    // --- DATA ---
    const content = {
        nav: {
            title: {
                en: "Emergency Response Hub",
                hi: "आपातकालीन प्रतिक्रिया केंद्र",
                mr: "आपत्कालीन प्रतिसाद केंद्र"
            },
            home: { en: "Home", hi: "होम", mr: "मुख्यपृष्ठ" },
            manuals: { en: "Manuals", hi: "मैनुअल", mr: "मॅन्युअल" },
            quickRef: { en: "Quick Reference", hi: "त्वरित संदर्भ", mr: "द्रुत संदर्भ" },
            contacts: { en: "Contacts", hi: "संपर्क", mr: "संपर्क" }
        },
        hero: {
            title: {
                en: "Complete Emergency Response Guide for India",
                hi: "भारत के लिए संपूर्ण आपातकालीन प्रतिक्रिया मार्गदर्शिका",
                mr: "भारतासाठी संपूर्ण आपत्कालीन प्रतिसाद मार्गदर्शक"
            },
            subtitle: {
                en: "Comprehensive, life-saving information tailored for Indian situations, climate, and resources",
                hi: "भारतीय परिस्थितियों, जलवायु और संसाधनों के लिए व्यापक, जीवन रक्षक जानकारी",
                mr: "भारतीय परिस्थिती, हवामान आणि संसाधनांसाठी सर्वसमावेशक, जीवन वाचवणारी माहिती"
            },
            cta: {
                manuals: { en: "Browse Manuals", hi: "मैनुअल ब्राउज़ करें", mr: "मॅन्युअल पहा" },
                quick: { en: "Quick Reference", hi: "त्वरित संदर्भ", mr: "द्रुत संदर्भ" }
            },
            stats: [
                { num: "11", label: { en: "Emergency Types", hi: "आपातकालीन प्रकार", mr: "आपत्कालीन प्रकार" } },
                { num: "200+", label: { en: "Pages of Content", hi: "पृष्ठों की सामग्री", mr: "सामग्रीची पृष्ठे" } },
                { num: "100%", label: { en: "Free Access", hi: "मुफ्त पहुंच", mr: "मोफत प्रवेश" } }
            ]
        },
        alert: {
            en: "⚠️ Emergency? Call 112 immediately. This manual is for educational purposes.",
            hi: "⚠️ आपातकाल? तुरंत 112 पर कॉल करें। यह मैनुअल केवल शैक्षिक उद्देश्यों के लिए है।",
            mr: "⚠️ आपत्कालीन? ताबडतोब 112 वर कॉल करा. हे मॅन्युअल केवळ शैक्षणिक हेतूंसाठी आहे."
        },
        sections: {
            manuals: { en: "Emergency Response Manuals", hi: "आपातकालीन प्रतिक्रिया मैनुअल", mr: "आपत्कालीन प्रतिसाद मॅन्युअल" },
            manualsSub: { en: "Select an emergency type to view the complete field manual", hi: "पूर्ण फील्ड मैनुअल देखने के लिए एक आपातकालीन प्रकार चुनें", mr: "संपूर्ण फील्ड मॅन्युअल पाहण्यासाठी आपत्कालीन प्रकार निवडा" },
            quick: { en: "Quick Reference Cards", hi: "त्वरित संदर्भ कार्ड", mr: "द्रुत संदर्भ कार्ड्स" },
            contacts: { en: "Indian Emergency Contacts", hi: "भारतीय आपातकालीन संपर्क", mr: "भारतीय आपत्कालीन संपर्क" }
        }
    };

    const manuals = [
        {
            id: '01-road-traffic-accidents',
            icon: '🚗',
            title: "Road Traffic Accidents & CPR",
            desc: "Scene safety, victim assessment, hemorrhage control, spinal management, CPR procedures, and AED operation.",
            tags: ["CPR", "Trauma", "Bleeding"],
            color: "emerald",
            trainingLink: "/aissms-firstaid/road-accident-cpr-training.html", // Keep as static HTML for now or migrate later
            trainingLabel: "🎬 Interactive CPR Training",
            file: "01-road-traffic-accidents.md",
            videos: [
                { title: "First Aid for Road Accident Victims", url: "https://www.youtube.com/watch?v=bdwmkUE05JA" },
                { title: "How to Perform CPR", url: "https://www.youtube.com/watch?v=Plse2FOkV4Q" }
            ]
        },
        {
            id: '02-fire-burns',
            icon: '🔥',
            title: "Fire & Burns",
            desc: "Fire safety, evacuation, suppression techniques, burn classification, treatment protocols, and smoke inhalation.",
            tags: ["Fire", "Burns", "Smoke"],
            color: "orange",
            trainingLink: "/aissms-firstaid/fire-burns-training.html",
            trainingLabel: "🔥 Interactive Fire & Burns Training",
            file: "02-fire-burns.md",
            videos: [
                { title: "First Aid Training: CPR", url: "https://www.youtube.com/watch?v=TsJ49Np3HS0" },
                { title: "CPR on Adults & Infants", url: "https://www.youtube.com/watch?v=BUhUiPeEX-8" }
            ]
        },
        {
            id: '03-flood-rescue',
            icon: '🌊',
            title: "Flood Rescue",
            desc: "Water rescue techniques, vehicle emergencies, drowning response, hypothermia management, and contamination prevention.",
            tags: ["Water", "Drowning", "Rescue"],
            color: "blue",
            trainingLink: "/aissms-firstaid/flood-rescue-training.html",
            trainingLabel: "🌊 Interactive Flood Rescue Training",
            file: "03-flood-rescue.md",
            videos: [
                { title: "CPR for Drowning Victims", url: "https://www.youtube.com/watch?v=Plse2FOkV4Q" }
            ]
        },
        {
            id: '04-earthquake',
            icon: '🌍',
            title: "Earthquake Survival",
            desc: "Drop-Cover-Hold, aftermath response, search and rescue, injury management, and structural safety assessment.",
            tags: ["Earthquake", "Collapse", "Safety"],
            color: "amber",
            trainingLink: "/aissms-firstaid/earthquake-training.html",
            trainingLabel: "🌍 Interactive Earthquake Training",
            file: "04-earthquake.md",
            videos: [
                { title: "Emergency Response & CPR", url: "https://www.youtube.com/watch?v=BUhUiPeEX-8" }
            ]
        },
        {
            id: '05-poisoning',
            icon: '☠️',
            title: "Poisoning & Overdose",
            desc: "Recognition, general management, specific poisons, drug overdoses, opioid response, and anaphylaxis treatment.",
            tags: ["Poison", "Overdose", "Naloxone"],
            color: "emerald",
            trainingLink: "/aissms-firstaid/poisoning-training.html",
            trainingLabel: "💊 Interactive Poisoning Training",
            file: "05-poisoning-overdose.md",
            videos: [
                { title: "First Aid for Accident Victims", url: "https://www.youtube.com/watch?v=bdwmkUE05JA" }
            ]
        },
        {
            id: '06-electrical',
            icon: '⚡',
            title: "Electrical Injury",
            desc: "Scene safety, rescue procedures, injury assessment, cardiac complications, lightning injuries, and prevention.",
            tags: ["Electrical", "Lightning", "Burns"],
            color: "yellow",
            trainingLink: "/aissms-firstaid/electrical-injury-training.html",
            trainingLabel: "⚡ Interactive Electrical Safety Training",
            file: "06-electrical-injury.md",
            videos: [
                { title: "Important First Aid Tips", url: "https://www.youtube.com/watch?v=vA_74bji3hI" }
            ]
        },
        {
            id: '07-animal-bites',
            icon: '🐍',
            title: "Snake & Animal Bites",
            desc: "Snake bite management, dog bites, wild animals, insect stings, marine injuries, and rabies prevention.",
            tags: ["Bites", "Venom", "Rabies"],
            color: "green",
            trainingLink: "/aissms-firstaid/animal-bites-training.html",
            trainingLabel: "🐍 Interactive Bites Training",
            file: "07-animal-bites.md",
            videos: [
                { title: "First Aid Training", url: "https://www.youtube.com/watch?v=TsJ49Np3HS0" }
            ]
        },
        {
            id: '08-heatstroke',
            icon: '☀️',
            title: "Heatstroke",
            desc: "Heat illness spectrum, recognition, cooling techniques, special populations, and prevention strategies.",
            tags: ["Heat", "Cooling", "Sun"],
            color: "orange",
            trainingLink: "/aissms-firstaid/heatstroke-training.html",
            trainingLabel: "☀️ Interactive Heatstroke Training",
            file: "08-heatstroke.md",
            videos: [
                { title: "Basic Techniques", url: "https://www.youtube.com/watch?v=bdwmkUE05JA" }
            ]
        },
        {
            id: '09-hypothermia',
            icon: '❄️',
            title: "Hypothermia",
            desc: "Hypothermia classification, frostbite treatment, rewarming techniques, cold water survival, and prevention.",
            tags: ["Cold", "Frostbite", "Rewarming"],
            color: "blue",
            trainingLink: "/aissms-firstaid/hypothermia-training.html",
            trainingLabel: "❄️ Interactive Hypothermia Training",
            file: "09-hypothermia.md",
            videos: [
                { title: "CPR Step-by-Step", url: "https://www.youtube.com/watch?v=Plse2FOkV4Q" }
            ]
        },
        {
            id: '10-collapse',
            icon: '🏢',
            title: "Building Collapse",
            desc: "Scene safety, search and rescue, victim extrication, crush syndrome, and hazard management.",
            tags: ["Collapse", "Rescue", "Crush"],
            color: "amber",
            trainingLink: "/aissms-firstaid/building-collapse-training.html",
            trainingLabel: "🏢 Interactive Collapse Training",
            file: "10-building-collapse.md",
            videos: [
                { title: "First Aid at Accident", url: "https://www.youtube.com/shorts/Oc8P0TWSUNw" }
            ]
        },
        {
            id: '11-chemical',
            icon: '☣️',
            title: "Chemical Exposure",
            desc: "Scene safety, decontamination, exposure routes, specific chemicals, and personal protective equipment.",
            tags: ["Chemical", "Hazmat", "Safety"],
            color: "emerald",
            trainingLink: "/aissms-firstaid/chemical-exposure-training.html",
            trainingLabel: "☣️ Interactive Chemical Training",
            file: "11-chemical-exposure.md",
            videos: [
                { title: "Important First Aid Tips", url: "https://www.youtube.com/watch?v=vA_74bji3hI" }
            ]
        }
    ];

    const quickRefs = [
        { icon: "🫀", title: "CPR - Adult", text: { en: "Depth: 5-6 cm | Rate: 100-120/min | Ratio: 30:2 | Position: Center of chest", hi: "गहराई: 5-6 सेमी | दर: 100-120/मिनट | अनुपात: 30:2", mr: "खोली: 5-6 सेमी | दर: 100-120/मिनट | प्रमाण: 30:2" } },
        { icon: "🩸", title: "Severe Bleeding", text: { en: "Direct pressure (10+ min) | Add layers if soaks through | Tourniquet if uncontrolled", hi: "सीधा दबाव (10+ मिनट) | भिगोने पर और परतें जोड़ें", mr: "थेट दाब (10+ मिनिटे) | भिजल्यावर अजून थार द्या" } },
        { icon: "☀️", title: "Heatstroke", text: { en: "Temp >40°C | Cool aggressively | Call 112", hi: "तापमान >40°C | आक्रामक रूप से ठंडा करें | 112 कॉल करें", mr: "तापमान >40°C | वेगाने थंड करा | 112 कॉल करा" } },
        { icon: "🐍", title: "Snake Bite", text: { en: "Immobilize limb | Keep calm | Go to hospital immediately | Do NOT suck venom", hi: "अंग स्थिर रखें | शांत रहें | तुरंत अस्पताल जाएं", mr: "अवयव स्थिर ठेवा | शांत रहा | तातडीने रुग्णालयात जा" } }
    ];

    const emergencyContacts = [
        { icon: "🚨", title: "National Emergency", number: "112", desc: { en: "All Emergencies", hi: "सभी आपातकाल", mr: "सर्व आपत्कालीन" } },
        { icon: "🚑", title: "Ambulance", number: "108", desc: { en: "Medical Emergency", hi: "चिकित्सा आपातकाल", mr: "वैद्यकीय आणीबाणी" } },
        { icon: "👮", title: "Police", number: "100", desc: { en: "Police Aid", hi: "पुलिस सहायता", mr: "पोलीस मदत" } },
        { icon: "🔥", title: "Fire", number: "101", desc: { en: "Fire Service", hi: "अग्निशमन सेवा", mr: "अग्निशमन सेवा" } }
    ];

    // --- HELPER FUNCTIONS ---

    const convertMarkdownToHTML = (markdown) => {
        if (!markdown) return '';

        const lines = markdown.split('\n');
        let html = '';
        let listType = null; // 'ul' or 'ol'

        const applyInlineStyles = (text) => {
            return text
                .replace(/\*\*(.*?)\*\*/g, '<strong class="text-emerald-300 font-semibold">$1</strong>')
                .replace(/\*(.*?)\*/g, '<em class="text-slate-300 italic">$1</em>')
                .replace(/`([^`]+)`/g, '<code class="bg-slate-800 text-emerald-400 px-1 py-0.5 rounded text-sm font-mono">$1</code>')
                .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" class="text-emerald-400 hover:underline">$1</a>');
        };

        const closeList = () => {
            if (listType) {
                html += `</${listType}>`;
                listType = null;
            }
        };

        lines.forEach(line => {
            const trimmed = line.trim();

            // Empty lines often signify breaking out of lists or just spacing
            if (!trimmed) {
                closeList();
                return;
            }

            // Headers
            if (trimmed.startsWith('#')) {
                closeList();
                const content = applyInlineStyles(trimmed.replace(/^#+\s/, ''));
                if (trimmed.startsWith('### ')) {
                    html += `<h3 class="text-xl font-bold text-white mt-6 mb-3">${content}</h3>`;
                } else if (trimmed.startsWith('## ')) {
                    html += `<h2 class="text-2xl font-bold text-emerald-400 mt-8 mb-4 border-b border-emerald-500/20 pb-2">${content}</h2>`;
                } else {
                    html += `<h1 class="text-3xl font-extrabold text-emerald-500 mb-6">${content}</h1>`;
                }
                return;
            }

            // Horizontal Rule
            if (trimmed === '---' || trimmed === '***') {
                closeList();
                html += '<hr class="border-emerald-500/30 my-8">';
                return;
            }

            // Blockquote
            if (trimmed.startsWith('> ')) {
                closeList();
                const content = applyInlineStyles(trimmed.substring(2));
                html += `<blockquote class="border-l-4 border-emerald-500 pl-4 py-2 my-4 bg-emerald-500/10 text-emerald-200 italic rounded-r">${content}</blockquote>`;
                return;
            }

            // Lists
            const isUl = trimmed.startsWith('- ') || trimmed.startsWith('* ');
            const isOl = /^\d+\.\s/.test(trimmed);

            if (isUl || isOl) {
                const currentType = isUl ? 'ul' : 'ol';
                // If switching list types, close the old one
                if (listType && listType !== currentType) {
                    closeList();
                }

                // Open new list if not open
                if (!listType) {
                    listType = currentType;
                    const style = isUl ? 'list-disc' : 'list-decimal';
                    html += `<${listType} class="list-inside mb-4 space-y-1 ml-4 text-slate-300 ${style}">`;
                }

                const rawContent = isUl ? trimmed.substring(2) : trimmed.replace(/^\d+\.\s/, '');
                html += `<li class="mb-1">${applyInlineStyles(rawContent)}</li>`;
                return;
            }

            // Normal Paragraphs
            closeList();
            html += `<p class="mb-4 text-slate-300 leading-relaxed">${applyInlineStyles(trimmed)}</p>`;
        });

        closeList(); // Final cleanup
        return html;
    };

    const fetchManual = async (filename) => {
        setIsLoading(true);
        try {
            const response = await fetch(`/aissms-firstaid/${filename}`);
            if (!response.ok) throw new Error("Manual not found");
            const text = await response.text();
            setManualContent(convertMarkdownToHTML(text));
        } catch (error) {
            console.error(error);
            setManualContent('<p class="text-red-500">Error loading manual content. Please try again.</p>');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (selectedManual) {
            fetchManual(selectedManual.file);
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'auto';
        }
    }, [selectedManual]);

    // --- RENDER ---
    return (
        <div className="min-h-screen bg-[#0A0F1A] text-white font-sans selection:bg-emerald-500/30">
            {/* Ambient Background */}
            <div className="fixed inset-0 pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-emerald-500/10 rounded-full blur-[120px]"></div>
                <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-500/10 rounded-full blur-[120px]"></div>
            </div>

            {/* Content Container */}
            <div className="relative z-10 pt-16"> {/* Offset for Fixed Navbar */}

                {/* Hero Section */}
                <section className="relative py-20 px-6 text-center overflow-hidden">
                    <div className="max-w-4xl mx-auto">
                        <div className="inline-block mb-4 px-3 py-1 bg-emerald-500/10 rounded-full border border-emerald-500/20 text-emerald-400 text-sm font-medium animate-fade-in-up">
                            🚑 {content.nav.title[activeLang]}
                        </div>
                        <h1 className="text-4xl md:text-6xl font-black mb-6 bg-gradient-to-r from-white to-emerald-400 bg-clip-text text-transparent drop-shadow-sm leading-tight">
                            {content.hero.title[activeLang]}
                        </h1>
                        <p className="text-lg md:text-xl text-slate-400 mb-10 max-w-2xl mx-auto leading-relaxed">
                            {content.hero.subtitle[activeLang]}
                        </p>

                        <div className="flex flex-col sm:flex-row justify-center gap-4 mb-12">
                            <button onClick={() => document.getElementById('manuals').scrollIntoView({ behavior: 'smooth' })} className="px-8 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-full shadow-lg shadow-emerald-500/20 transition-all transform hover:scale-105 active:scale-95 flex items-center justify-center gap-2">
                                {content.hero.cta.manuals[activeLang]} <ChevronRight size={18} />
                            </button>
                            <button onClick={() => document.getElementById('quick-ref').scrollIntoView({ behavior: 'smooth' })} className="px-8 py-3 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-full border border-slate-700 transition-all transform hover:scale-105 active:scale-95">
                                {content.hero.cta.quick[activeLang]}
                            </button>
                        </div>

                        {/* Stats */}
                        <div className="grid grid-cols-3 gap-6 max-w-2xl mx-auto border-t border-slate-800 pt-8">
                            {content.hero.stats.map((stat, i) => (
                                <div key={i} className="text-center">
                                    <div className="text-3xl font-bold text-emerald-400 mb-1">{stat.num}</div>
                                    <div className="text-xs text-slate-500 uppercase tracking-wider">{stat.label[activeLang]}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Switcher & Alert */}
                <div className="container mx-auto px-6 mb-12 flex flex-col items-center gap-6">
                    <div className="flex p-1 bg-slate-800/50 rounded-lg border border-slate-700/50 backdrop-blur-md">
                        {['en', 'hi', 'mr'].map((lang) => (
                            <button
                                key={lang}
                                onClick={() => setActiveLang(lang)}
                                className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${activeLang === lang ? 'bg-emerald-500 text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}
                            >
                                {lang.toUpperCase()}
                            </button>
                        ))}
                    </div>

                    <div className="w-full max-w-4xl bg-red-500/10 border border-red-500/20 rounded-xl p-4 flex items-start gap-3 backdrop-blur-sm">
                        <AlertTriangle className="text-red-500 shrink-0 mt-0.5" />
                        <p className="text-red-200 text-sm md:text-base leading-relaxed">
                            {content.alert[activeLang]}
                        </p>
                    </div>
                </div>

                {/* Manuals Grid */}
                <section id="manuals" className="py-16 px-6 bg-slate-900/50">
                    <div className="container mx-auto max-w-6xl">
                        <div className="text-center mb-12">
                            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">{content.sections.manuals[activeLang]}</h2>
                            <p className="text-slate-400">{content.sections.manualsSub[activeLang]}</p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {manuals.map((manual) => (
                                <div
                                    key={manual.id}
                                    onClick={() => setSelectedManual(manual)}
                                    className="group bg-slate-800/50 hover:bg-slate-800 border border-slate-700 hover:border-emerald-500/30 rounded-2xl p-6 transition-all duration-300 hover:shadow-2xl hover:shadow-emerald-500/10 flex flex-col cursor-pointer"
                                >
                                    <div className="flex items-start justify-between mb-4">
                                        <span className="text-4xl">{manual.icon}</span>
                                        <div className="flex gap-2">
                                            {manual.tags.slice(0, 2).map(tag => (
                                                <span key={tag} className="text-[10px] uppercase font-bold tracking-wider px-2 py-1 bg-slate-900 rounded text-slate-400">{tag}</span>
                                            ))}
                                        </div>
                                    </div>
                                    <h3 className="text-xl font-bold text-white mb-2 group-hover:text-emerald-400 transition-colors">{manual.title}</h3>
                                    <p className="text-slate-400 text-sm mb-6 flex-grow leading-relaxed">{manual.desc}</p>

                                    {/* Video Links Mini-Section */}
                                    <div className="mb-6 p-4 bg-slate-900/50 rounded-xl border border-slate-700/50">
                                        <p className="text-xs font-semibold text-slate-500 uppercase mb-3 flex items-center gap-1">
                                            <Share2 size={12} /> Video Resources
                                        </p>
                                        <div className="space-y-2">
                                            {manual.videos.map((vid, idx) => (
                                                <a key={idx} href={vid.url} target="_blank" rel="noopener noreferrer" className="block text-xs text-emerald-400 hover:text-emerald-300 truncate hover:underline">
                                                    ▶ {vid.title}
                                                </a>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="mt-auto space-y-3">
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setSelectedManual(manual);
                                            }}
                                            className="w-full py-2.5 px-4 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium transition-colors border border-slate-600"
                                        >
                                            View Manual
                                        </button>
                                        <a href={manual.trainingLink} className="block w-full py-2.5 px-4 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 hover:text-emerald-300 rounded-lg font-medium transition-colors text-center border border-emerald-500/20">
                                            {manual.trainingLabel}
                                        </a>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Quick Reference */}
                <section id="quick-ref" className="py-16 px-6">
                    <div className="container mx-auto max-w-5xl">
                        <div className="flex items-center gap-4 mb-8">
                            <div className="h-px bg-slate-700 flex-grow"></div>
                            <h2 className="text-2xl font-bold text-slate-300 uppercase tracking-widest">{content.sections.quick[activeLang]}</h2>
                            <div className="h-px bg-slate-700 flex-grow"></div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            {quickRefs.map((item, i) => (
                                <div key={i} className="bg-gradient-to-br from-slate-800 to-slate-900 p-6 rounded-xl border border-slate-700 hover:border-slate-600 transition-colors">
                                    <div className="text-3xl mb-3">{item.icon}</div>
                                    <h3 className="font-bold text-lg text-white mb-2">{item.title}</h3>
                                    <p className="text-sm text-slate-400 leading-snug">{item.text[activeLang]}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Emergency Contacts */}
                <section className="py-16 px-6 bg-emerald-900/20 border-t border-emerald-500/20">
                    <div className="container mx-auto max-w-5xl">
                        <h2 className="text-3xl font-bold text-center mb-10 text-white">{content.sections.contacts[activeLang]}</h2>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                            {emergencyContacts.map((contact, i) => (
                                <div key={i} className="bg-slate-900/80 backdrop-blur p-6 rounded-2xl border border-emerald-500/20 text-center hover:transform hover:-translate-y-1 transition-transform duration-300">
                                    <div className="text-4xl mb-4">{contact.icon}</div>
                                    <h3 className="font-bold text-slate-300 mb-1">{contact.title}</h3>
                                    <a href={`tel:${contact.number}`} className="text-3xl font-black text-emerald-400 block mb-2 hover:text-emerald-300">{contact.number}</a>
                                    <p className="text-xs text-slate-500 uppercase tracking-wide">{contact.desc[activeLang]}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

            </div>

            {/* Manual Modal */}
            {selectedManual && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
                    <div className="bg-[#0f172a] w-full max-w-4xl max-h-[90vh] rounded-2xl shadow-2xl border border-slate-700 flex flex-col overflow-hidden animate-slide-up">
                        {/* Modal Header */}
                        <div className="p-4 border-b border-slate-700 flex items-center justify-between bg-slate-900/50">
                            <div className="flex items-center gap-3">
                                <span className="text-2xl">{selectedManual.icon}</span>
                                <h2 className="text-lg md:text-xl font-bold text-white truncate">{selectedManual.title}</h2>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => window.print()}
                                    className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                                    title="Print Manual"
                                >
                                    <Printer size={20} />
                                </button>
                                <button
                                    onClick={() => setSelectedManual(null)}
                                    className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-900/20 rounded-lg transition-colors"
                                >
                                    <X size={24} />
                                </button>
                            </div>
                        </div>

                        {/* Modal Content */}
                        <div className="flex-1 overflow-y-auto p-6 md:p-10 custom-scrollbar bg-[#0f172a]">
                            {isLoading ? (
                                <div className="flex flex-col items-center justify-center h-64 space-y-4">
                                    <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                                    <p className="text-slate-400 animate-pulse">Loading manual content...</p>
                                </div>
                            ) : (
                                <div
                                    className="prose prose-invert prose-emerald max-w-none"
                                    dangerouslySetInnerHTML={{ __html: manualContent }}
                                />
                            )}
                        </div>

                        {/* Modal Footer */}
                        <div className="p-4 border-t border-slate-700 bg-slate-900/50 flex justify-between items-center text-xs text-slate-500">
                            <p>Always call 112 for real emergencies.</p>
                            <div className="flex gap-2">
                                <a href={selectedManual.trainingLink} className="text-emerald-400 hover:underline">Interactive Training</a>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 8px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: #1e293b; 
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #334155; 
                    border-radius: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: #475569; 
                }
                @keyframes fade-in {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                @keyframes slide-up {
                    from { transform: translateY(20px); opacity: 0; }
                    to { transform: translateY(0); opacity: 1; }
                }
                .animate-fade-in {
                    animation: fade-in 0.2s ease-out;
                }
                .animate-slide-up {
                    animation: slide-up 0.3s ease-out;
                }
            `}</style>
        </div>
    );
};

export default FirstAidManualPage;
