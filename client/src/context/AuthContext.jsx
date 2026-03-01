import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('ff_user')) || null;
        } catch { return null; }
    });
    const [token, setToken] = useState(() => localStorage.getItem('ff_token') || null);

    const login = (userData, jwtToken) => {
        localStorage.setItem('ff_user', JSON.stringify(userData));
        localStorage.setItem('ff_token', jwtToken);
        setUser(userData);
        setToken(jwtToken);
    };

    const logout = () => {
        localStorage.removeItem('ff_user');
        localStorage.removeItem('ff_token');
        setUser(null);
        setToken(null);
    };

    return (
        <AuthContext.Provider value={{ user, token, login, logout, isAuthenticated: !!token }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
};
