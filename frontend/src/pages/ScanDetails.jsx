import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../services/api';
import SeverityBadge from '../components/SeverityBadge';
import StatusBadge from '../components/StatusBadge';
import AlertBox from '../components/AlertBox';

function ScanDetails() {
    const { scanId } = useParams();
    const navigate = useNavigate();

    const [scan, setScan] = useState(null);
    const [disclaimer, setDisclaimer] = useState('');
    const [vulnerabilities, setVulnerabilities] = useState([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    const [filters, setFilters] = useState({
        severity: '',
        status: '',
        search: '',
        sortBy: 'line_number',
        order: 'asc'
    });

    const [loading, setLoading] = useState(true);
    const [reportLoading, setReportLoading] = useState(false);
    const [error, setError] = useState('');
    const [reportMessage, setReportMessage] = useState('');

    useEffect(() => {
        let active = true;

        const params = new URLSearchParams({
            page: String(page),
            limit: '10',
            sortBy: filters.sortBy,
            order: filters.order
        });
        if (filters.severity) params.set('severity', filters.severity);
        if (filters.status) params.set('status', filters.status);
        if (filters.search.trim()) params.set('search', filters.search.trim());

        Promise.all([
            apiRequest(`/scans/${scanId}`),
            apiRequest(`/scans/${scanId}/vulnerabilities?${params.toString()}`)
        ])
            .then(([scanData, vulnData]) => {
                if (!active) return;
                setScan(scanData.scan);
                setDisclaimer(scanData.disclaimer || '');
                setVulnerabilities(vulnData.vulnerabilities || []);
                setTotal(vulnData.total || 0);
                setTotalPages(vulnData.totalPages || 1);
            })
            .catch((err) => {
                if (active) setError(err.message);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [scanId, page, filters]);

    function handleFilterChange(e) {
        setPage(1);
        setFilters({
            ...filters,
            [e.target.name]: e.target.value
        });
    }

    async function handleGenerateReport(format) {
        setError('');
        setReportMessage('');
        setReportLoading(true);
        try {
            await apiRequest(`/scans/${scanId}/reports`, {
                method: 'POST',
                body: JSON.stringify({
                    report_format: format,
                    report_title: `${scan?.submission_id?.project_id?.project_name || 'Scan'} (${format.toUpperCase()})`
                })
            });
            setReportMessage(`${format.toUpperCase()} report generated. Visit Reports to download it.`);
        } catch (err) {
            setError(err.message);
        } finally {
            setReportLoading(false);
        }
    }

    if (loading) {
        return <div className="max-w-7xl mx-auto p-6 text-slate-600">Loading scan details...</div>;
    }

    const summary = scan?.severity_summary || { Critical: 0, High: 0, Medium: 0, Low: 0 };

    return (
        <div className="max-w-7xl mx-auto p-6 space-y-6">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-wrap justify-between items-start gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Scan Results</h1>
                    <p className="text-sm text-slate-600 mt-1">
                        Project:{' '}
                        <strong>{scan?.submission_id?.project_id?.project_name || 'Project'}</strong> · Submission:{' '}
                        <strong>{scan?.submission_id?.file_name}</strong>
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                        Status: <span className="capitalize font-medium">{scan?.scan_status}</span> · Total Potential Findings:{' '}
                        <strong>{scan?.total_findings || 0}</strong>
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        disabled={reportLoading}
                        onClick={() => handleGenerateReport('pdf')}
                        className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-lg cursor-pointer"
                    >
                        Export PDF Report
                    </button>
                    <button
                        type="button"
                        disabled={reportLoading}
                        onClick={() => handleGenerateReport('csv')}
                        className="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-medium rounded-lg cursor-pointer"
                    >
                        Export CSV Report
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate('/reports')}
                        className="px-3.5 py-2 bg-cyan-700 hover:bg-cyan-800 text-white text-xs font-medium rounded-lg cursor-pointer"
                    >
                        View Reports
                    </button>
                </div>
            </div>

            {disclaimer && <AlertBox type="warning">{disclaimer}</AlertBox>}
            {error && <AlertBox type="error">{error}</AlertBox>}
            {reportMessage && <AlertBox type="success">{reportMessage}</AlertBox>}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <div className="text-xs text-rose-600 font-semibold uppercase">Critical</div>
                    <div className="text-2xl font-bold text-slate-900 mt-1">{summary.Critical}</div>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <div className="text-xs text-orange-600 font-semibold uppercase">High</div>
                    <div className="text-2xl font-bold text-slate-900 mt-1">{summary.High}</div>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <div className="text-xs text-amber-600 font-semibold uppercase">Medium</div>
                    <div className="text-2xl font-bold text-slate-900 mt-1">{summary.Medium}</div>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <div className="text-xs text-sky-600 font-semibold uppercase">Low</div>
                    <div className="text-2xl font-bold text-slate-900 mt-1">{summary.Low}</div>
                </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <input
                        type="text"
                        name="search"
                        value={filters.search}
                        onChange={handleFilterChange}
                        placeholder="Search file, rule, or code..."
                        className="px-3 py-2 border border-slate-300 rounded-lg text-sm lg:col-span-2"
                    />
                    <select
                        name="severity"
                        value={filters.severity}
                        onChange={handleFilterChange}
                        className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    >
                        <option value="">All Severities</option>
                        <option value="Critical">Critical</option>
                        <option value="High">High</option>
                        <option value="Medium">Medium</option>
                        <option value="Low">Low</option>
                    </select>
                    <select
                        name="status"
                        value={filters.status}
                        onChange={handleFilterChange}
                        className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    >
                        <option value="">All Statuses</option>
                        <option value="Open">Open</option>
                        <option value="Confirmed">Confirmed</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                        <option value="False Positive">False Positive</option>
                    </select>
                    <select
                        name="sortBy"
                        value={filters.sortBy}
                        onChange={handleFilterChange}
                        className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    >
                        <option value="line_number">Sort: Line Number</option>
                        <option value="severity">Sort: Severity</option>
                        <option value="status">Sort: Status</option>
                    </select>
                </div>

                {vulnerabilities.length === 0 ? (
                    <p className="text-sm text-slate-500 py-6 text-center">
                        No matching potential findings for the current filters.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 text-slate-600">
                                    <th className="py-2.5 pr-4">Severity</th>
                                    <th className="py-2.5 pr-4">Potential Finding</th>
                                    <th className="py-2.5 pr-4">File & Line</th>
                                    <th className="py-2.5 pr-4">Status</th>
                                    <th className="py-2.5">Review</th>
                                </tr>
                            </thead>
                            <tbody>
                                {vulnerabilities.map((vuln) => (
                                    <tr key={vuln._id} className="border-b border-slate-100">
                                        <td className="py-3 pr-4">
                                            <SeverityBadge severity={vuln.severity} />
                                        </td>
                                        <td className="py-3 pr-4">
                                            <div className="font-medium text-slate-900">{vuln.title}</div>
                                            <div className="text-xs text-slate-500 font-mono truncate max-w-md">
                                                {vuln.code_excerpt}
                                            </div>
                                        </td>
                                        <td className="py-3 pr-4 text-slate-700 font-mono text-xs">
                                            {vuln.file_name}:{vuln.line_number}
                                        </td>
                                        <td className="py-3 pr-4">
                                            <StatusBadge status={vuln.status} />
                                        </td>
                                        <td className="py-3">
                                            <Link
                                                to={`/vulnerabilities/${vuln._id}`}
                                                className="text-cyan-700 font-medium hover:underline"
                                            >
                                                Inspect
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
                    <span>Showing page {page} of {totalPages} ({total} total)</span>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            disabled={page <= 1}
                            onClick={() => setPage((p) => p - 1)}
                            className="px-3 py-1.5 border border-slate-300 rounded disabled:opacity-50 cursor-pointer"
                        >
                            Previous
                        </button>
                        <button
                            type="button"
                            disabled={page >= totalPages}
                            onClick={() => setPage((p) => p + 1)}
                            className="px-3 py-1.5 border border-slate-300 rounded disabled:opacity-50 cursor-pointer"
                        >
                            Next
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default ScanDetails;
