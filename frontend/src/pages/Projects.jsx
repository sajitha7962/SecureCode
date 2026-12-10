import React, { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../services/api';
import { AuthContext } from '../context/AuthContext';

function Projects() {
    const { user } = useContext(AuthContext);
    const [projects, setProjects] = useState([]);
    const [analysts, setAnalysts] = useState([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState('');
    const [formData, setFormData] = useState({
        project_name: '',
        description: '',
        language: 'javascript',
        repository_url: '',
        status: 'active',
        assigned_analysts: []
    });

    async function fetchProjects(query = '') {
        try {
            setLoading(true);
            const encoded = query ? `?search=${encodeURIComponent(query)}` : '';
            const data = await apiRequest(`/projects${encoded}`);
            setProjects(data.projects || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        let active = true;
        apiRequest('/projects')
            .then((data) => {
                if (active) setProjects(data.projects || []);
            })
            .catch((err) => {
                if (active) setError(err.message);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        apiRequest('/users/analysts')
            .then((data) => {
                if (active) setAnalysts(data.analysts || []);
            })
            .catch(() => {});

        return () => {
            active = false;
        };
    }, []);

    function handleChange(e) {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    }

    function toggleAnalyst(analystId) {
        const current = formData.assigned_analysts;
        if (current.includes(analystId)) {
            setFormData({
                ...formData,
                assigned_analysts: current.filter((id) => id !== analystId)
            });
        } else {
            setFormData({
                ...formData,
                assigned_analysts: [...current, analystId]
            });
        }
    }

    function openCreateForm() {
        setEditingId('');
        setFormData({
            project_name: '',
            description: '',
            language: 'javascript',
            repository_url: '',
            status: 'active',
            assigned_analysts: []
        });
        setShowForm(true);
    }

    function openEditForm(project) {
        setEditingId(project._id);
        setFormData({
            project_name: project.project_name || '',
            description: project.description || '',
            language: project.language || 'javascript',
            repository_url: project.repository_url || '',
            status: project.status || 'active',
            assigned_analysts: (project.assigned_analysts || []).map((a) => a._id || a)
        });
        setShowForm(true);
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setError('');

        try {
            if (editingId) {
                await apiRequest(`/projects/${editingId}`, {
                    method: 'PUT',
                    body: JSON.stringify(formData)
                });
            } else {
                await apiRequest('/projects', {
                    method: 'POST',
                    body: JSON.stringify(formData)
                });
            }
            setShowForm(false);
            fetchProjects(search);
        } catch (err) {
            setError(err.message);
        }
    }

    async function handleDelete(projectId) {
        if (!window.confirm('Are you sure you want to delete this project?')) return;
        try {
            await apiRequest(`/projects/${projectId}`, { method: 'DELETE' });
            fetchProjects(search);
        } catch (err) {
            setError(err.message);
        }
    }

    function handleSearchSubmit(e) {
        e.preventDefault();
        fetchProjects(search);
    }

    return (
        <div className="max-w-7xl mx-auto p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Projects</h1>
                    <p className="text-sm text-slate-600">
                        Create and manage code repositories for security analysis.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={openCreateForm}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg cursor-pointer"
                >
                    + New Project
                </button>
            </div>

            {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-sm">
                    {error}
                </div>
            )}

            <form onSubmit={handleSearchSubmit} className="flex gap-2 max-w-md">
                <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search projects by name or language..."
                    className="flex-1 px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm"
                />
                <button
                    type="submit"
                    className="px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-medium cursor-pointer"
                >
                    Search
                </button>
            </form>

            {showForm && (
                <form
                    onSubmit={handleSubmit}
                    className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4"
                >
                    <h2 className="text-lg font-semibold text-slate-800">
                        {editingId ? 'Edit Project' : 'Create New Project'}
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">
                                Project Name
                            </label>
                            <input
                                type="text"
                                name="project_name"
                                value={formData.project_name}
                                onChange={handleChange}
                                required
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">
                                Primary Language
                            </label>
                            <select
                                name="language"
                                value={formData.language}
                                onChange={handleChange}
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                            >
                                <option value="javascript">JavaScript</option>
                                <option value="typescript">TypeScript</option>
                                <option value="python">Python</option>
                                <option value="java">Java</option>
                                <option value="php">PHP</option>
                                <option value="mixed">Mixed (.zip)</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">
                                Repository URL (optional)
                            </label>
                            <input
                                type="text"
                                name="repository_url"
                                value={formData.repository_url}
                                onChange={handleChange}
                                placeholder="https://github.com/..."
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                            />
                        </div>

                        {editingId && (
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">
                                    Status
                                </label>
                                <select
                                    name="status"
                                    value={formData.status}
                                    onChange={handleChange}
                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                                >
                                    <option value="active">Active</option>
                                    <option value="completed">Completed</option>
                                    <option value="archived">Archived</option>
                                </select>
                            </div>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                            Description
                        </label>
                        <textarea
                            name="description"
                            rows="2"
                            value={formData.description}
                            onChange={handleChange}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                        />
                    </div>

                    {analysts.length > 0 && (
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">
                                Assign Security Analysts (optional)
                            </label>
                            <div className="flex flex-wrap gap-3">
                                {analysts.map((analyst) => (
                                    <label
                                        key={analyst._id}
                                        className="flex items-center gap-2 text-sm text-slate-700 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 cursor-pointer"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={formData.assigned_analysts.includes(analyst._id)}
                                            onChange={() => toggleAnalyst(analyst._id)}
                                        />
                                        <span>{analyst.name} ({analyst.email})</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="flex gap-3">
                        <button
                            type="submit"
                            className="px-4 py-2 bg-cyan-700 hover:bg-cyan-800 text-white text-sm font-medium rounded-lg cursor-pointer"
                        >
                            {editingId ? 'Save Changes' : 'Create Project'}
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowForm(false)}
                            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-lg cursor-pointer"
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            {loading ? (
                <p className="text-slate-600 text-sm">Loading projects...</p>
            ) : projects.length === 0 ? (
                <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-500">
                    No projects found. Create your first project to upload code and run a security scan.
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {projects.map((project) => {
                        const isOwnerOrAdmin =
                            user?.role === 'admin' ||
                            project.owner_id?._id === user?._id ||
                            project.owner_id?._id === user?.id;

                        return (
                            <div
                                key={project._id}
                                className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between gap-4"
                            >
                                <div>
                                    <div className="flex items-start justify-between gap-2">
                                        <Link
                                            to={`/projects/${project._id}`}
                                            className="text-lg font-semibold text-slate-900 hover:text-cyan-700"
                                        >
                                            {project.project_name}
                                        </Link>
                                        <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-slate-100 text-slate-700 capitalize">
                                            {project.status}
                                        </span>
                                    </div>
                                    <p className="text-sm text-slate-600 mt-1 line-clamp-2">
                                        {project.description || 'No description provided.'}
                                    </p>
                                    <div className="mt-3 text-xs text-slate-500 space-y-1">
                                        <div>Language: <span className="font-medium text-slate-700">{project.language}</span></div>
                                        <div>Owner: <span className="font-medium text-slate-700">{project.owner_id?.name || 'Unknown'}</span></div>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-sm">
                                    <Link
                                        to={`/projects/${project._id}`}
                                        className="text-cyan-700 font-medium hover:underline"
                                    >
                                        View Details
                                    </Link>
                                    {isOwnerOrAdmin && (
                                        <div className="flex gap-3">
                                            <button
                                                type="button"
                                                onClick={() => openEditForm(project)}
                                                className="text-slate-600 hover:text-slate-900 cursor-pointer"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(project._id)}
                                                className="text-rose-600 hover:text-rose-800 cursor-pointer"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export default Projects;
