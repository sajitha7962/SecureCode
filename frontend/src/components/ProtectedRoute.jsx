import React, { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

function ProtectedRoute({ children, allowedRoles }) {
    const { user, loading } = useContext(AuthContext);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center text-slate-600">
                Loading session...
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (allowedRoles && !allowedRoles.includes(user.role)) {
        return (
            <div className="max-w-3xl mx-auto mt-10 p-6 bg-white border border-rose-200 rounded-lg shadow-sm">
                <h2 className="text-lg font-semibold text-rose-700">Access Denied</h2>
                <p className="text-slate-600 mt-1">
                    You do not have permission to view this page.
                </p>
            </div>
        );
    }

    return children;
}

export default ProtectedRoute;
