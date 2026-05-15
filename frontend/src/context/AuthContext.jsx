import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

// Enable sending cookies with every request
axios.defaults.withCredentials = true;

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const API_BASE = "http://localhost:8000/api/v1/auth";

    useEffect(() => {
        // Just fetch user on load. Cookies are sent automatically.
        fetchUser();
    }, []);

    const fetchUser = async () => {
        try {
            const res = await axios.get(`${API_BASE}/me`);
            setUser(res.data);
        } catch (err) {
            setUser(null);
        } finally {
            setLoading(false);
        }
    };

    const signup = async (formData) => {
        const res = await axios.post(`${API_BASE}/signup`, formData);
        // We don't set user here because they need to verify first
        return res.data;
    };

    const login = async (email, password) => {
        const res = await axios.post(`${API_BASE}/login`, { email, password });
        setUser(res.data.user);
        return res.data;
    };

    const verifyEmail = async (email, otp) => {
        const res = await axios.post(`${API_BASE}/verify-email`, { email, otp });
        // On success, backend returns tokens and user
        setUser(res.data.user);
        return res.data;
    };

    const resendOTP = async (email) => {
        const res = await axios.post(`${API_BASE}/resend-otp`, { email });
        return res.data;
    };

    const logout = async () => {
        try {
            await axios.post(`${API_BASE}/logout`);
        } catch (err) {
            console.error("Logout failed", err);
        } finally {
            setUser(null);
        }
    };

    return (
        <AuthContext.Provider value={{ user, setUser, signup, login, logout, verifyEmail, resendOTP, loading, fetchUser }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
