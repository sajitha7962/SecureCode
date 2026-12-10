import React from 'react';

const STATUS_STYLES = {
    Open: 'bg-rose-50 text-rose-700 border-rose-200',
    Confirmed: 'bg-orange-50 text-orange-700 border-orange-200',
    'In Progress': 'bg-amber-50 text-amber-700 border-amber-200',
    Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'False Positive': 'bg-slate-100 text-slate-600 border-slate-300'
};

function StatusBadge({ status }) {
    const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
    return (
        <span className={`inline-block px-2.5 py-0.5 text-xs font-medium rounded-full border ${style}`}>
            {status}
        </span>
    );
}

export default StatusBadge;
