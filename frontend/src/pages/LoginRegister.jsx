import React, { useContext, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { AuthContext } from '../context/AuthContext';

const loginSchema = z.object({
    email: z.string().email({ message: 'Please enter a valid email address' }),
    password: z.string().min(6, { message: 'Password must be at least 6 characters' })
});

const registerSchema = z.object({
    name: z.string().min(2, { message: 'Name must be at least 2 characters' }),
    email: z.string().email({ message: 'Please enter a valid email address' }),
    password: z.string().min(6, { message: 'Password must be at least 6 characters' })
});

function LoginRegister() {
    const { user, login, register } = useContext(AuthContext);
    const navigate = useNavigate();

    const [isRegisterMode, setIsRegisterMode] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: ''
    });
    const [fieldErrors, setFieldErrors] = useState({});
    const [serverError, setServerError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    if (user) {
        return <Navigate to="/dashboard" replace />;
    }

    function handleChange(e) {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    }

    function toggleMode() {
        setIsRegisterMode(!isRegisterMode);
        setFieldErrors({});
        setServerError('');
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setServerError('');

        const schema = isRegisterMode ? registerSchema : loginSchema;
        const result = schema.safeParse(formData);

        if (!result.success) {
            setFieldErrors(result.error.flatten().fieldErrors);
            return;
        }

        setFieldErrors({});
        setSubmitting(true);

        try {
            if (isRegisterMode) {
                await register({
                    name: formData.name,
                    email: formData.email,
                    password: formData.password
                });
            } else {
                await login({
                    email: formData.email,
                    password: formData.password
                });
            }
            navigate('/dashboard');
        } catch (err) {
            setServerError(err.message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-100 px-4">
            <div className="w-full max-w-md bg-white rounded-xl shadow-md border border-slate-200 p-8">
                <div className="text-center mb-6">
                    <h1 className="text-2xl font-bold text-slate-900">SecureCode</h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Source Code Vulnerability Analysis Platform
                    </p>
                </div>

                <h2 className="text-lg font-semibold text-slate-800 mb-4">
                    {isRegisterMode ? 'Create Developer Account' : 'Sign In'}
                </h2>

                {serverError && (
                    <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
                        {serverError}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    {isRegisterMode && (
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">
                                Full Name
                            </label>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                placeholder="Enter your name"
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
                            />
                            {fieldErrors.name && (
                                <p className="text-xs text-rose-600 mt-1">{fieldErrors.name[0]}</p>
                            )}
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                            Email Address
                        </label>
                        <input
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            placeholder="you@example.com"
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        />
                        {fieldErrors.email && (
                            <p className="text-xs text-rose-600 mt-1">{fieldErrors.email[0]}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                            Password
                        </label>
                        <input
                            type="password"
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            placeholder="Minimum 6 characters"
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        />
                        {fieldErrors.password && (
                            <p className="text-xs text-rose-600 mt-1">{fieldErrors.password[0]}</p>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-lg transition disabled:opacity-60 cursor-pointer"
                    >
                        {submitting
                            ? 'Please wait...'
                            : isRegisterMode
                                ? 'Create Account'
                                : 'Login'}
                    </button>
                </form>

                <div className="mt-5 text-center text-sm text-slate-600">
                    {isRegisterMode ? 'Already have an account?' : 'Need a developer account?'}{' '}
                    <button
                        type="button"
                        onClick={toggleMode}
                        className="text-cyan-700 font-medium hover:underline cursor-pointer"
                    >
                        {isRegisterMode ? 'Sign In' : 'Register'}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default LoginRegister;
