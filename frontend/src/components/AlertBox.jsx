import React from 'react';

const VARIANT_STYLES = {
    info: 'bg-sky-50 border-sky-200 text-sky-800',
    warning: 'bg-amber-50 border-amber-200 text-amber-800',
    error: 'bg-rose-50 border-rose-200 text-rose-700',
    success: 'bg-emerald-50 border-emerald-200 text-emerald-700'
};

function AlertBox({ type = 'info', children }) {
    if (!children) return null;
    const style = VARIANT_STYLES[type] || VARIANT_STYLES.info;
    return (
        <div className={`p-3.5 rounded-lg border text-sm ${style}`}>
            {children}
        </div>
    );
}

export default AlertBox;
