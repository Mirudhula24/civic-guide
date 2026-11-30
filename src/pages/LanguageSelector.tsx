import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAppContext, type LanguageType } from '../context/AppContext';
import { AuroraBackground } from '@/components/AuroraBackground';
import { Card } from '@/components/ui/card';
import { APP_LANGUAGES } from '@/lib/languages';

const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.05,
            delayChildren: 0.05,
        },
    },
};

const itemVariants = {
    hidden: { opacity: 0, y: 16 },
    visible: {
        opacity: 1,
        y: 0,
        transition: {
            duration: 0.35,
            ease: [0.25, 0.46, 0.45, 0.94] as const,
        },
    },
};

export default function LanguageSelector() {
    const { language, setLanguage } = useAppContext();
    const navigate = useNavigate();

    const handleLanguageSelect = (code: LanguageType) => {
        setLanguage(code);
        navigate(-1);
    };

    return (
        <AuroraBackground className="bg-gradient-to-br from-background to-background/50">
            <main className="flex-1 flex flex-col items-center justify-center min-h-screen px-4 py-12 relative z-10 w-full">
                <motion.div
                    className="w-full max-w-4xl mx-auto space-y-8"
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                >
                    {/* Header — solid text so labels never render as blank transparent blocks */}
                    <motion.div className="text-center space-y-4" variants={itemVariants}>
                        <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground">
                            Choose your language
                        </h1>
                        <p className="text-xl text-muted-foreground">
                            अपनी भाषा चुनें • మీ భాషను ఎంచుకోండి • உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்
                        </p>
                    </motion.div>

                    {/* Language Grid — single stagger parent; avoid nested containerVariants opacity traps */}
                    <motion.div
                        className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mt-12"
                        variants={containerVariants}
                    >
                        {APP_LANGUAGES.map((lang) => (
                            <motion.div
                                key={lang.code}
                                variants={itemVariants}
                                whileHover={{ scale: 1.03 }}
                                whileTap={{ scale: 0.97 }}
                            >
                                <Card
                                    role="button"
                                    tabIndex={0}
                                    aria-label={`${lang.nativeName} (${lang.name})`}
                                    onClick={() => handleLanguageSelect(lang.code)}
                                    onKeyDown={(event) => {
                                        if (event.key === 'Enter' || event.key === ' ') {
                                            event.preventDefault();
                                            handleLanguageSelect(lang.code);
                                        }
                                    }}
                                    className={`
                    cursor-pointer p-6 flex flex-col items-center justify-center gap-3 text-center min-h-[7rem]
                    backdrop-blur-xl bg-card/60 border-white/10 hover:border-primary/50 transition-all duration-300
                    ${language === lang.code ? 'ring-2 ring-orange-500 border-orange-500 bg-orange-500/10 shadow-[0_0_15px_rgba(249,115,22,0.5)]' : ''}
                  `}
                                >
                                    <span className="text-2xl font-semibold text-foreground leading-snug">
                                        {lang.nativeName}
                                    </span>
                                    <span className="text-sm text-muted-foreground font-medium">
                                        {lang.name}
                                    </span>
                                </Card>
                            </motion.div>
                        ))}
                    </motion.div>
                </motion.div>
            </main>
        </AuroraBackground>
    );
}
