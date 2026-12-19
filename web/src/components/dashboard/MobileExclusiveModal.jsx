import React, { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

const MobileExclusiveModal = ({ isOpen, onClose }) => {
    const overlayRef = useRef(null);
    const contentRef = useRef(null);

    useEffect(() => {
        if (isOpen) {
            gsap.to(overlayRef.current, { opacity: 1, duration: 0.4, ease: 'power2.out' });
            gsap.fromTo(contentRef.current, 
                { scale: 0.9, y: 30, opacity: 0 },
                { scale: 1, y: 0, opacity: 1, duration: 0.5, ease: 'back.out(1.4)' }
            );

            const handleKeyDown = (e) => {
                if (e.key === 'Escape') handleClose();
            };
            window.addEventListener('keydown', handleKeyDown);
            return () => window.removeEventListener('keydown', handleKeyDown);
        }
    }, [isOpen]);

    const handleClose = () => {
        gsap.to(contentRef.current, { scale: 0.9, y: 20, opacity: 0, duration: 0.3, ease: 'power2.in' });
        gsap.to(overlayRef.current, { autoAlpha: 0, duration: 0.4, ease: 'power2.in', onComplete: onClose });
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 sm:p-6">
            {/* Backdrop */}
            <div 
                ref={overlayRef}
                onClick={handleClose}
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm opacity-0"
            />
            
            {/* Modal Content */}
            <div 
                ref={contentRef}
                className="relative w-full max-w-sm sm:max-w-md bg-white border border-[#2171B5]/15 rounded-3xl p-6 sm:p-8 text-center space-y-5 shadow-2xl overflow-hidden opacity-0"
            >
                {/* Top Accent Bar */}
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#2171B5] via-[#4b9ee5] to-[#2171B5]" />

                {/* Close Button Top Right */}
                <button
                    type="button"
                    onClick={handleClose}
                    className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer text-sm"
                    aria-label="Close"
                >
                    ✕
                </button>
                
                {/* Icon Container */}
                <div className="pt-2">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#f0f7fd] border border-[#2171B5]/20 flex items-center justify-center mx-auto">
                        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="text-[#2171B5]">
                            <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
                            <line x1="12" y1="18" x2="12.01" y2="18" />
                        </svg>
                    </div>
                </div>

                {/* Badge */}
                <div>
                    <span className="inline-block px-3 py-1 rounded-full bg-[#f0f7fd] border border-[#2171B5]/20 font-montserrat text-[11px] font-bold uppercase tracking-wider text-[#2171B5]">
                        Mobile App Only
                    </span>
                </div>

                {/* Text Content */}
                <div className="space-y-2.5">
                    <h2 className="font-montserrat text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight leading-snug">
                        Available on <span className="text-[#2171B5]">Mobile App</span>
                    </h2>
                    <p className="font-montserrat text-xs sm:text-sm text-[#475569] font-normal leading-relaxed max-w-xs mx-auto">
                        This lesson is exclusively available on our mobile app. Please open the Happy Life app on your phone or tablet to access this content.
                    </p>
                </div>

                {/* Actions */}
                <div className="pt-2">
                    <button
                        type="button"
                        onClick={handleClose}
                        className="w-full bg-[#2171B5] hover:bg-[#1b5c94] text-white py-3.5 px-6 rounded-xl font-montserrat text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg shadow-[#2171B5]/25 hover:shadow-[#2171B5]/40 active:scale-95 cursor-pointer"
                    >
                        Back to Course
                    </button>
                </div>
            </div>
        </div>
    );
};

export default MobileExclusiveModal;
