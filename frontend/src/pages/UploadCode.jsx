import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { apiRequest, uploadWithProgress } from '../services/api';

const ALLOWED_EXTENSIONS = ['.js', '.jsx', '.ts', '.py', '.java', '.php', '.zip'];

function UploadCode() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const [projects, setProjects] = useState([]);
    const [selectedProjectId, setSelectedProjectId] = useState(searchParams.get('projectId') || '');
    const [selectedFile, setSelectedFile] = useState(null);
    const [progress, setProgress] = useState(0);
    const [uploading, setUploading] = useState(false);
    const [runScanAfterUpload, setRunScanAfterUpload] = useState(true);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    useEffect(() => {
        let active = true;
        apiRequest('/projects?limit=50')
            .then((data) => {
                if (!active) return;
                const list = data.projects || [];
                setProjects(list);
                if (list.length > 0) {
                    setSelectedProjectId((prev) => prev || list[0]._id);
                }
            })
            .catch((err) => {
                if (active) setError(err.message);
            });
        return () => {
            active = false;
        };
    }, []);

    function handleFileChange(e) {
        setError('');
        setSuccessMessage('');
        const file = e.target.files?.[0];
        if (!file) {
            setSelectedFile(null);
            return;
        }

        const lowerName = file.name.toLowerCase();
        const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
        if (!hasAllowedExt) {
            setError(`Unsupported file type. Allowed: ${ALLOWED_EXTENSIONS.join(', ')}`);
            setSelectedFile(null);
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            setError('File size exceeds the 10 MB upload limit');
            setSelectedFile(null);
            return;
        }

        setSelectedFile(file);
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setError('');
        setSuccessMessage('');

        if (!selectedProjectId) {
            setError('Please select a project first');
            return;
        }
        if (!selectedFile) {
            setError('Please choose a supported source file or .zip archive');
            return;
        }

        const formData = new FormData();
        formData.append('file', selectedFile);

        setUploading(true);
        setProgress(0);

        try {
            const uploadRes = await uploadWithProgress(
                `/projects/${selectedProjectId}/submissions`,
                formData,
                (pct) => setProgress(pct)
            );

            const submission = uploadRes.submission;

            if (runScanAfterUpload) {
                const scanRes = await apiRequest(`/submissions/${submission._id}/scans`, {
                    method: 'POST'
                });
                navigate(`/scans/${scanRes.scan._id}`);
                return;
            }

            setSuccessMessage(`Uploaded "${submission.file_name}" successfully.`);
            setSelectedFile(null);
        } catch (err) {
            setError(err.message);
        } finally {
            setUploading(false);
        }
    }

    return (
        <div className="max-w-2xl mx-auto p-6">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-5">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Upload Source Code</h1>
                    <p className="text-sm text-slate-600 mt-1">
                        Supported files: .js, .jsx, .ts, .py, .java, .php, or a .zip project folder. Uploaded code is stored privately and never executed.
                    </p>
                </div>

                {error && (
                    <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-sm">
                        {error}
                    </div>
                )}
                {successMessage && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-sm">
                        {successMessage}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                            Target Project
                        </label>
                        <select
                            value={selectedProjectId}
                            onChange={(e) => setSelectedProjectId(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                        >
                            <option value="">-- Select a project --</option>
                            {projects.map((p) => (
                                <option key={p._id} value={p._id}>
                                    {p.project_name} ({p.language})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                            Source File or .zip Archive
                        </label>
                        <input
                            type="file"
                            accept=".js,.jsx,.ts,.py,.java,.php,.zip"
                            onChange={handleFileChange}
                            className="w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-slate-100 file:text-slate-800 hover:file:bg-slate-200"
                        />
                        {selectedFile && (
                            <p className="text-xs text-slate-500 mt-1">
                                Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                            </p>
                        )}
                    </div>

                    <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={runScanAfterUpload}
                            onChange={(e) => setRunScanAfterUpload(e.target.checked)}
                        />
                        <span>Start static vulnerability scan immediately after upload</span>
                    </label>

                    {uploading && (
                        <div>
                            <div className="flex justify-between text-xs text-slate-600 mb-1">
                                <span>Uploading...</span>
                                <span>{progress}%</span>
                            </div>
                            <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                                <div
                                    className="bg-cyan-600 h-2 transition-all"
                                    style={{ width: `${progress}%` }}
                                />
                            </div>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={uploading}
                        className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg disabled:opacity-60 cursor-pointer"
                    >
                        {uploading ? 'Processing...' : 'Upload Code'}
                    </button>
                </form>
            </div>
        </div>
    );
}

export default UploadCode;
