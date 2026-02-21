import React, { useState, useEffect, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

// Custom smooth scroll with easing for a buttery-smooth feel
const smoothScrollTo = (targetId) => {
    const el = document.querySelector(targetId);
    if (!el) return;

    const targetPosition = el.getBoundingClientRect().top + window.pageYOffset - 72; // offset for navbar height
    const startPosition = window.pageYOffset;
    const distance = targetPosition - startPosition;
    const duration = 900;
    let startTime = null;

    // Ease-in-out cubic for silky smoothness
    const easeInOutCubic = (t) => {
        return t < 0.5
            ? 4 * t * t * t
            : 1 - Math.pow(-2 * t + 2, 3) / 2;
    };

    const animation = (currentTime) => {
        if (!startTime) startTime = currentTime;
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const ease = easeInOutCubic(progress);

        window.scrollTo(0, startPosition + distance * ease);

        if (progress < 1) {
            requestAnimationFrame(animation);
        }
    };

    requestAnimationFrame(animation);
};

const Navbar = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [activeSection, setActiveSection] = useState('home');
    const location = useLocation();
    const navigate = useNavigate();

    // Detect scroll for background change + active section tracking
    useEffect(() => {
        const sections = ['home', 'about', 'features', 'how-it-works', 'solutions'];

        const onScroll = () => {
            setScrolled(window.scrollY > 20);

            // Find which section is currently in view
            let current = 'home';
            for (const id of sections) {
                const el = document.getElementById(id);
                if (el) {
                    const rect = el.getBoundingClientRect();
                    if (rect.top <= 120) {
                        current = id;
                    }
                }
            }
            setActiveSection(current);
        };

        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    const navLinks = [
        { name: 'Home', id: 'home', icon: '🏠' },
        { name: 'About', id: 'about', icon: '📊' },
        { name: 'Features', id: 'features', icon: '⚡' },
        { name: 'Solutions', id: 'solutions', icon: '🛡️' },
        { name: 'Firstaid Manual', id: 'first-aid', icon: '🏥', isRoute: true },
    ];

    const handleNavClick = useCallback((link) => {
        setIsOpen(false);
        if (link.isRoute) {
            navigate(`/${link.id}`);
        } else if (location.pathname !== '/') {
            navigate('/');
            setTimeout(() => smoothScrollTo(`#${link.id}`), 400);
        } else {
            smoothScrollTo(`#${link.id}`);
        }
    }, [location.pathname, navigate]);

    return (
        <nav
            className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${scrolled
                ? 'bg-[#0d1117]/90 backdrop-blur-2xl shadow-2xl shadow-black/30 border-b border-emerald-500/10'
                : 'bg-transparent'
                }`}
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    {/* Logo */}
                    <div className="flex-shrink-0">
                        <button
                            onClick={() => handleNavClick('home')}
                            className="flex items-center gap-2.5 group cursor-pointer"
                        >
                            <div className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-600/30 group-hover:shadow-emerald-500/50 group-hover:scale-110 transition-all duration-300">
                                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                </svg>
                            </div>
                            <span className="text-lg font-bold text-white tracking-tight">ResQ</span>
                        </button>
                    </div>

                    {/* Desktop Tab Navigation */}
                    <div className="hidden lg:flex items-center gap-6">
                        <div className="flex items-center bg-white/[0.04] border border-white/[0.06] rounded-2xl p-1 gap-0.5">
                            {navLinks.map((link) => {
                                const isActive = activeSection === link.id;
                                return (
                                    <button
                                        key={link.id}
                                        onClick={() => handleNavClick(link)}
                                        className={`
                      relative px-4 py-2 rounded-xl text-sm font-medium cursor-pointer
                      transition-all duration-300 ease-out
                      ${isActive
                                                ? 'bg-emerald-500/15 text-emerald-400 shadow-sm shadow-emerald-500/10 border border-emerald-500/20'
                                                : 'text-gray-400 hover:text-white hover:bg-white/[0.06] border border-transparent'
                                            }
                    `}
                                    >
                                        <span className="flex items-center gap-1.5 whitespace-nowrap">
                                            <span className="text-xs">{link.icon}</span>
                                            {link.name}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        <Link
                            to="/authority/login"
                            className="px-4 py-2.5 text-sm font-semibold text-gray-300 hover:text-white border border-white/10 hover:border-white/20 rounded-xl transition-all duration-300"
                        >
                            Authority Login
                        </Link>
                        <Link
                            to="/login"
                            className="px-5 py-2.5 text-sm font-semibold bg-gradient-to-r from-emerald-600 to-emerald-500 text-white rounded-xl shadow-lg shadow-emerald-600/25 hover:shadow-emerald-500/40 hover:scale-105 active:scale-95 transition-all duration-300"
                        >
                            Get Started
                        </Link>
                    </div>

                    {/* Mobile Menu Button */}
                    <div className="flex lg:hidden">
                        <button
                            onClick={() => setIsOpen(!isOpen)}
                            type="button"
                            className="inline-flex items-center justify-center p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-all duration-200"
                        >
                            <span className="sr-only">Open main menu</span>
                            {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile Menu */}
            <div
                className={`lg:hidden transition-all duration-400 ease-in-out overflow-hidden ${isOpen ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'
                    }`}
            >
                <div className="px-4 pt-3 pb-5 bg-[#0d1117]/95 backdrop-blur-2xl border-t border-white/5">
                    <div className="grid grid-cols-2 gap-2 mb-3">
                        {navLinks.map((link) => {
                            const isActive = activeSection === link.id;
                            return (
                                <button
                                    key={link.id}
                                    onClick={() => handleNavClick(link)}
                                    className={`
                    flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium cursor-pointer
                    transition-all duration-200
                    ${isActive
                                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                                            : 'text-gray-400 hover:text-white bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06]'
                                        }
                  `}
                                >
                                    <span>{link.icon}</span>
                                    {link.name}
                                </button>
                            );
                        })}
                    </div>
                    <Link
                        to="/authority/login"
                        onClick={() => setIsOpen(false)}
                        className="block text-center px-4 py-3 mb-2 text-sm font-semibold text-gray-300 border border-white/10 rounded-xl"
                    >
                        Authority Login
                    </Link>
                    <Link
                        to="/login"
                        onClick={() => setIsOpen(false)}
                        className="block text-center px-4 py-3 text-sm font-semibold bg-gradient-to-r from-emerald-600 to-emerald-500 text-white rounded-xl shadow-lg shadow-emerald-600/25"
                    >
                        Get Started
                    </Link>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
