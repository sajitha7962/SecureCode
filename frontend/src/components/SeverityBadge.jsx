import React from 'react';

const SEVERITY_STYLES = {
    Critical: 'bg-rose-100 text-rose-800 border-rose-200',
    High: 'bg-orange-100 text-orange-800 border-orange-200',
    Medium: 'bg-amber-100 text-amber-800 border-amber-200',
    Low: 'bg-sky-100 text-sky-800 border-sky-200'
};

function SeverityBadge({ severity }) {
    const style = SEVERITY_STYLES[severity] || 'bg-slate-100 text-slate-700 border-slate-200';
    return (
        <span className={`inline-block px-2.5 py-0.5 text-xs font-semibold rounded-full border ${style}`}>
            {severity}
        </span>
    );
}

export default SeverityBadge;
