import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../services/api';

function Dashboard() {
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        async function fetchDashboard() {
            try {
                const data = await apiRequest('/dashboard');
                setSummary(data);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }
        fetchDashboard();
    }, []);

    if (loading) {
        return <div className="max-w-7xl mx-auto p-6 text-slate-600">Loading dashboard...</div>;
    }

    if (error) {
        return (
            <div className="max-w-7xl mx-auto p-6">
                <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg">
                    {error}
                </div>
            </div>
        );
    }

    const severity = summary?.severitySummary || { Critical: 0, High: 0, Medium: 0, Low: 0 };

    return (
        <div className="max-w-7xl mx-auto p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Security Dashboard</h1>
                    <p className="text-sm text-slate-600">
                        Overview of projects, static code scans, and potential findings.
                    </p>
                </div>
                <div className="flex gap-3">
                    <Link
                        to="/projects"
                        className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
                    >
                        Manage Projects
                    </Link>
                    <Link
                        to="/upload"
                        className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800"
                    >
                        Upload & Scan Code
                    </Link>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <p className="text-sm text-slate-500">Accessible Projects</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1">{summary?.projectCount || 0}</p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <p className="text-sm text-slate-500">Code Submissions</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1">{summary?.submissionCount || 0}</p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <p className="text-sm text-slate-500">Completed / Total Scans</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1">{summary?.scanCount || 0}</p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <p className="text-sm text-slate-500">Critical & High Findings</p>
                    <p className="text-3xl font-bold text-rose-600 mt-1">
                        {severity.Critical + severity.High}
                    </p>
                </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <h2 className="text-base font-semibold text-slate-800 mb-3">Severity Breakdown</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                    <div className="p-3 rounded-lg bg-rose-50 border border-rose-200">
                        <div className="text-xs font-semibold text-rose-700 uppercase">Critical</div>
                        <div className="text-2xl font-bold text-rose-800 mt-1">{severity.Critical}</div>
                    </div>
                    <div className="p-3 rounded-lg bg-orange-50 border border-orange-200">
                        <div className="text-xs font-semibold text-orange-700 uppercase">High</div>
                        <div className="text-2xl font-bold text-orange-800 mt-1">{severity.High}</div>
                    </div>
                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                        <div className="text-xs font-semibold text-amber-700 uppercase">Medium</div>
                        <div className="text-2xl font-bold text-amber-800 mt-1">{severity.Medium}</div>
                    </div>
                    <div className="p-3 rounded-lg bg-sky-50 border border-sky-200">
                        <div className="text-xs font-semibold text-sky-700 uppercase">Low</div>
                        <div className="text-2xl font-bold text-sky-800 mt-1">{severity.Low}</div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <h2 className="text-base font-semibold text-slate-800 mb-3">Recent Scans</h2>
                    {summary?.recentScans?.length === 0 ? (
                        <p className="text-sm text-slate-500">No scans run yet.</p>
                    ) : (
                        <div className="space-y-3">
                            {summary.recentScans.map((scan) => (
                                <Link
                                    key={scan._id}
                                    to={`/scans/${scan._id}`}
                                    className="block p-3 rounded-lg border border-slate-200 hover:border-cyan-400 hover:bg-slate-50 transition"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="font-medium text-slate-800 text-sm">
                                            {scan.submission_id?.project_id?.project_name || 'Project'} —{' '}
                                            {scan.submission_id?.file_name}
                                        </span>
                                        <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                                            {scan.total_findings} findings
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-1">
                                        Status: {scan.scan_status} · {new Date(scan.started_at).toLocaleString()}
                                    </p>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <h2 className="text-base font-semibold text-slate-800 mb-3">Recent Potential Findings</h2>
                    {summary?.recentFindings?.length === 0 ? (
                        <p className="text-sm text-slate-500">No findings recorded yet.</p>
                    ) : (
                        <div className="space-y-3">
                            {summary.recentFindings.map((finding) => (
                                <Link
                                    key={finding._id}
                                    to={`/vulnerabilities/${finding._id}`}
                                    className="block p-3 rounded-lg border border-slate-200 hover:border-cyan-400 hover:bg-slate-50 transition"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-medium text-slate-800 text-sm">
                                            {finding.title}
                                        </span>
                                        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                            {finding.severity}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-1">
                                        {finding.file_name} (Line {finding.line_number}) · Status: {finding.status}
                                    </p>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default Dashboard;
