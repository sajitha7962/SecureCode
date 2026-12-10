import React, { useEffect, useState } from 'react';
import { AuthContext } from './AuthContext';
import { apiRequest } from '../services/api';

function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('securecode_token')));

    async function refreshUser() {
        const token = localStorage.getItem('securecode_token');
        if (!token) {
            setUser(null);
            setLoading(false);
            return;
        }

        try {
            const data = await apiRequest('/auth/me');
            setUser(data.user);
        } catch {
            localStorage.removeItem('securecode_token');
            setUser(null);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        const token = localStorage.getItem('securecode_token');
        if (!token) return;

        let active = true;
        apiRequest('/auth/me')
            .then((data) => {
                if (active) setUser(data.user);
            })
            .catch(() => {
                localStorage.removeItem('securecode_token');
                if (active) setUser(null);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, []);

    async function login(credentials) {
        const data = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify(credentials)
        });
        localStorage.setItem('securecode_token', data.token);
        setUser(data.user);
        return data.user;
    }

    async function register(payload) {
        const data = await apiRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify(payload)
        });
        localStorage.setItem('securecode_token', data.token);
        setUser(data.user);
        return data.user;
    }

    async function logout() {
        try {
            await apiRequest('/auth/logout', { method: 'POST' });
        } catch {
            // Clear local session even if token already expired
        }
        localStorage.removeItem('securecode_token');
        setUser(null);
    }

    return (
        <AuthContext.Provider
            value={{
                user,
                setUser,
                loading,
                login,
                register,
                logout,
                refreshUser
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export default AuthProvider;
