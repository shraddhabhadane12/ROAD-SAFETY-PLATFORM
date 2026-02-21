import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
    const scrollTo = (anchor) => {
        const el = document.querySelector(anchor);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
    };

    return (
        <footer className="relative z-10 bg-[#0A0F1A] border-t border-white/5 pt-12 pb-6">
            <div className="max-w-6xl mx-auto px-4 sm:px-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-10">

                    {/* Brand */}
                    <div className="md:col-span-1">
                        <div className="flex items-center gap-2 mb-4">
                            <div className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-600/30">
                                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                </svg>
                            </div>
                            <span className="text-lg font-bold text-white tracking-tight">ResQ</span>
                        </div>
                        <p className="text-sm text-gray-500 leading-relaxed mb-4">
                            AI-powered road safety platform. Every second counts.
                        </p>
                        <p className="text-xs text-gray-600 leading-relaxed">
                            🎓 Built by team at<br />
                            <span className="text-emerald-500 font-semibold">AISSMS College of Engineering</span><br />
                            Pune, Maharashtra
                        </p>
                    </div>

                    {/* Quick Links */}
                    <div>
                        <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Explore</h4>
                        <ul className="space-y-3 text-sm">
                            <li>
                                <button onClick={() => scrollTo('#about')} className="text-gray-500 hover:text-emerald-400 transition-colors cursor-pointer">
                                    About Us
                                </button>
                            </li>
                            <li>
                                <button onClick={() => scrollTo('#features')} className="text-gray-500 hover:text-emerald-400 transition-colors cursor-pointer">
                                    Features
                                </button>
                            </li>
                            <li>
                                <button onClick={() => scrollTo('#how-it-works')} className="text-gray-500 hover:text-emerald-400 transition-colors cursor-pointer">
                                    How It Works
                                </button>
                            </li>
                            <li>
                                <Link to="/first-aid" className="text-gray-500 hover:text-emerald-400 transition-colors">
                                    🏥 First Aid Manuals
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Access */}
                    <div>
                        <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Get Started</h4>
                        <ul className="space-y-3 text-sm">
                            <li>
                                <Link to="/register" className="text-gray-500 hover:text-emerald-400 transition-colors">
                                    Register
                                </Link>
                            </li>
                            <li>
                                <Link to="/login" className="text-gray-500 hover:text-emerald-400 transition-colors">
                                    Login
                                </Link>
                            </li>
                            <li>
                                <Link to="/authority/login" className="text-gray-500 hover:text-emerald-400 transition-colors">
                                    Authority Portal
                                </Link>
                            </li>
                            <li>
                                <Link to="/dashboard" className="text-gray-500 hover:text-emerald-400 transition-colors">
                                    My Dashboard
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Emergency Numbers */}
                    <div>
                        <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">🆘 Emergency</h4>
                        <ul className="space-y-3 text-sm">
                            <li className="flex items-center gap-2">
                                <span className="w-7 h-7 bg-red-500/15 border border-red-500/30 rounded-lg flex items-center justify-center text-xs">🚨</span>
                                <div>
                                    <a href="tel:112" className="text-red-400 font-bold text-base hover:text-red-300 transition-colors">112</a>
                                    <p className="text-gray-600 text-xs">National Emergency</p>
                                </div>
                            </li>
                            <li className="flex items-center gap-2">
                                <span className="w-7 h-7 bg-emerald-500/15 border border-emerald-500/30 rounded-lg flex items-center justify-center text-xs">🚑</span>
                                <div>
                                    <a href="tel:108" className="text-emerald-400 font-bold text-base hover:text-emerald-300 transition-colors">108</a>
                                    <p className="text-gray-600 text-xs">Ambulance</p>
                                </div>
                            </li>
                            <li className="flex items-center gap-2">
                                <span className="w-7 h-7 bg-orange-500/15 border border-orange-500/30 rounded-lg flex items-center justify-center text-xs">🔥</span>
                                <div>
                                    <a href="tel:101" className="text-orange-400 font-bold text-base hover:text-orange-300 transition-colors">101</a>
                                    <p className="text-gray-600 text-xs">Fire Brigade</p>
                                </div>
                            </li>
                            <li className="flex items-center gap-2">
                                <span className="w-7 h-7 bg-blue-500/15 border border-blue-500/30 rounded-lg flex items-center justify-center text-xs">👮</span>
                                <div>
                                    <a href="tel:100" className="text-blue-400 font-bold text-base hover:text-blue-300 transition-colors">100</a>
                                    <p className="text-gray-600 text-xs">Police</p>
                                </div>
                            </li>
                        </ul>
                    </div>
                </div>

                {/* Bottom bar */}
                <div className="pt-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <p className="text-xs text-gray-600">© {new Date().getFullYear()} ResQ — AISSMS Hackathon Project 🏆</p>
                    <p className="text-xs text-gray-700">Built with ❤️ for safer Indian roads</p>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
