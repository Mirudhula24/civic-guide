import React, { createContext, useContext, useState, ReactNode } from 'react';
import { APP_LANGUAGES, type LanguageCode } from '@/lib/languages';

export type LanguageType = LanguageCode;

const LANGUAGE_CODES = new Set<string>(APP_LANGUAGES.map((lang) => lang.code));

function resolveLanguage(value: string | null): LanguageType {
    if (value && LANGUAGE_CODES.has(value)) {
        return value as LanguageType;
    }
    return 'en';
}

interface AppContextType {
    language: LanguageType;
    setLanguage: (lang: LanguageType) => void;
    userId: string | null;
    setUserId: (id: string | null) => void;
    userName: string | null;
    setUserName: (name: string | null) => void;
    phone: string | null;
    setPhone: (phone: string | null) => void;
    clearIdentity: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
    const [language, setLanguageState] = useState<LanguageType>(() => {
        return resolveLanguage(localStorage.getItem('civicbridge_language'));
    });

    const [userId, setUserIdState] = useState<string | null>(() => {
        return localStorage.getItem('civicbridge_userId');
    });

    const [userName, setUserNameState] = useState<string | null>(() => {
        return localStorage.getItem('civicbridge_userName');
    });

    const [phone, setPhoneState] = useState<string | null>(() => {
        return localStorage.getItem('civicbridge_phone');
    });

    const setLanguage = (lang: LanguageType) => {
        const next = resolveLanguage(lang);
        setLanguageState(next);
        localStorage.setItem('civicbridge_language', next);
    };

    const setUserId = (id: string | null) => {
        setUserIdState(id);
        if (id) {
            localStorage.setItem('civicbridge_userId', id);
        } else {
            localStorage.removeItem('civicbridge_userId');
        }
    };

    const setUserName = (name: string | null) => {
        setUserNameState(name);
        if (name) {
            localStorage.setItem('civicbridge_userName', name);
        } else {
            localStorage.removeItem('civicbridge_userName');
        }
    };

    const setPhone = (value: string | null) => {
        setPhoneState(value);
        if (value) {
            localStorage.setItem('civicbridge_phone', value);
        } else {
            localStorage.removeItem('civicbridge_phone');
        }
    };

    const clearIdentity = () => {
        setUserId(null);
        setUserName(null);
        setPhone(null);
    };

    return (
        <AppContext.Provider
            value={{
                language,
                setLanguage,
                userId,
                setUserId,
                userName,
                setUserName,
                phone,
                setPhone,
                clearIdentity,
            }}
        >
            {children}
        </AppContext.Provider>
    );
};

export const useAppContext = () => {
    const context = useContext(AppContext);
    if (context === undefined) {
        throw new Error('useAppContext must be used within an AppProvider');
    }
    return context;
};
