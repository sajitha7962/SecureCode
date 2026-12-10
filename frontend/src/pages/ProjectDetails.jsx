import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../services/api';

function ProjectDetails() {
    const { projectId } = useParams();
    const navigate = useNavigate();

    const [project, setProject] = useState(null);
    const [submissions, setSubmissions] = useState([]);
    const [scans, setScans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [scanningId, setScanningId] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        Promise.all([
            apiRequest(`/projects/${projectId}`),
            apiRequest(`/projects/${projectId}/submissions`),
            apiRequest(`/projects/${projectId}/scans`)
        ])
            .then(([projRes, subRes, scanRes]) => {
                if (!active) return;
                setProject(projRes.project);
                setSubmissions(subRes.submissions || []);
                setScans(scanRes.scans || []);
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
    }, [projectId]);

    async function handleStartScan(submissionId) {
        setError('');
        setScanningId(submissionId);
        try {
            const data = await apiRequest(`/submissions/${submissionId}/scans`, {
                method: 'POST'
            });
            navigate(`/scans/${data.scan._id}`);
        } catch (err) {
            setError(err.message);
            setScanningId('');
        }
    }

    if (loading) {
        return <div className="max-w-7xl mx-auto p-6 text-slate-600">Loading project details...</div>;
    }

    if (error && !project) {
        return (
            <div className="max-w-7xl mx-auto p-6">
                <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg">{error}</div>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto p-6 space-y-6">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-wrap justify-between items-start gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">{project?.project_name}</h1>
                    <p className="text-sm text-slate-600 mt-1">{project?.description || 'No description'}</p>
                    <div className="flex flex-wrap gap-4 mt-3 text-xs text-slate-500">
                        <span>Language: <strong className="text-slate-700">{project?.language}</strong></span>
                        <span>Status: <strong className="text-slate-700 capitalize">{project?.status}</strong></span>
                        <span>Owner: <strong className="text-slate-700">{project?.owner_id?.name}</strong></span>
                        {project?.assigned_analysts?.length > 0 && (
                            <span>
                                Analysts:{' '}
                                <strong className="text-slate-700">
                                    {project.assigned_analysts.map((a) => a.name).join(', ')}
                                </strong>
                            </span>
                        )}
                    </div>
                </div>
                <Link
                    to={`/upload?projectId=${projectId}`}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg"
                >
                    Upload Source Code
                </Link>
            </div>

            {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-sm">
                    {error}
                </div>
            )}

            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-800 mb-4">Code Submissions</h2>
                {submissions.length === 0 ? (
                    <p className="text-sm text-slate-500">No source files uploaded yet.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 text-slate-600">
                                    <th className="py-2.5 pr-4">File / Archive</th>
                                    <th className="py-2.5 pr-4">Language</th>
                                    <th className="py-2.5 pr-4">Files Count</th>
                                    <th className="py-2.5 pr-4">Uploaded At</th>
                                    <th className="py-2.5">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {submissions.map((sub) => (
                                    <tr key={sub._id} className="border-b border-slate-100">
                                        <td className="py-3 pr-4 font-medium text-slate-800">{sub.file_name}</td>
                                        <td className="py-3 pr-4 text-slate-600">{sub.language}</td>
                                        <td className="py-3 pr-4 text-slate-600">
                                            {sub.extracted_files?.length || 1}
                                        </td>
                                        <td className="py-3 pr-4 text-slate-500">
                                            {new Date(sub.submitted_at).toLocaleString()}
                                        </td>
                                        <td className="py-3">
                                            <button
                                                type="button"
                                                disabled={scanningId === sub._id}
                                                onClick={() => handleStartScan(sub._id)}
                                                className="px-3 py-1.5 bg-cyan-700 hover:bg-cyan-800 text-white text-xs font-medium rounded-md disabled:opacity-60 cursor-pointer"
                                            >
                                                {scanningId === sub._id ? 'Scanning...' : 'Run Static Scan'}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-800 mb-4">Scan History</h2>
                {scans.length === 0 ? (
                    <p className="text-sm text-slate-500">No scans executed yet.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 text-slate-600">
                                    <th className="py-2.5 pr-4">Submission</th>
                                    <th className="py-2.5 pr-4">Status</th>
                                    <th className="py-2.5 pr-4">Findings</th>
                                    <th className="py-2.5 pr-4">Started</th>
                                    <th className="py-2.5">Details</th>
                                </tr>
                            </thead>
                            <tbody>
                                {scans.map((scan) => (
                                    <tr key={scan._id} className="border-b border-slate-100">
                                        <td className="py-3 pr-4 font-medium text-slate-800">
                                            {scan.submission_id?.file_name || 'Submission'}
                                        </td>
                                        <td className="py-3 pr-4 capitalize text-slate-600">{scan.scan_status}</td>
                                        <td className="py-3 pr-4 font-semibold text-slate-800">{scan.total_findings}</td>
                                        <td className="py-3 pr-4 text-slate-500">
                                            {new Date(scan.started_at).toLocaleString()}
                                        </td>
                                        <td className="py-3">
                                            <Link
                                                to={`/scans/${scan._id}`}
                                                className="text-cyan-700 font-medium hover:underline"
                                            >
                                                View Scan
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}

export default ProjectDetails;
