import React, { useContext } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

function Navbar() {
    const { user, logout } = useContext(AuthContext);
    const location = useLocation();
    const navigate = useNavigate();

    async function handleLogout() {
        await logout();
        navigate('/login');
    }

    if (!user) return null;

    const navItems = [
        { to: '/dashboard', label: 'Dashboard' },
        { to: '/projects', label: 'Projects' },
        { to: '/upload', label: 'Upload Code' },
        { to: '/reports', label: 'Reports' },
        { to: '/profile', label: 'Profile' }
    ];

    if (user.role === 'admin') {
        navItems.push({ to: '/admin', label: 'Admin' });
    }

    return (
        <nav className="bg-slate-900 text-white border-b border-slate-800 shadow-sm">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-6">
                    <Link to="/dashboard" className="text-lg font-bold tracking-tight text-cyan-400">
                        SecureCode
                    </Link>
                    <ul className="flex flex-wrap items-center gap-4 list-none m-0 p-0 text-sm">
                        {navItems.map((item) => {
                            const active = location.pathname.startsWith(item.to);
                            return (
                                <li key={item.to}>
                                    <Link
                                        to={item.to}
                                        className={`px-2.5 py-1.5 rounded-md font-medium transition ${
                                            active
                                                ? 'bg-slate-800 text-cyan-300'
                                                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                                        }`}
                                    >
                                        {item.label}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </div>

                <div className="flex items-center gap-3 text-sm">
                    <span className="text-slate-300 hidden sm:inline">
                        {user.name}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold uppercase bg-cyan-900/60 text-cyan-300 border border-cyan-700/50">
                        {user.role}
                    </span>
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-rose-600 text-slate-200 hover:text-white font-medium transition cursor-pointer"
                    >
                        Logout
                    </button>
                </div>
            </div>
        </nav>
    );
}

export default Navbar;
