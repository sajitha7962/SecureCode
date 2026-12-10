import React, { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import SeverityBadge from '../components/SeverityBadge';
import AlertBox from '../components/AlertBox';

function Admin() {
    const [activeTab, setActiveTab] = useState('users');
    const [overview, setOverview] = useState(null);
    const [users, setUsers] = useState([]);
    const [rules, setRules] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    const [newRule, setNewRule] = useState({
        rule_code: '',
        rule_name: '',
        language: 'javascript',
        category: 'Unsafe Code Execution',
        pattern: '',
        severity: 'Medium',
        description: '',
        remediation: ''
    });

    useEffect(() => {
        let active = true;
        Promise.all([
            apiRequest('/admin/overview'),
            apiRequest('/admin/users?limit=50'),
            apiRequest('/admin/scan-rules')
        ])
            .then(([overviewRes, usersRes, rulesRes]) => {
                if (!active) return;
                setOverview(overviewRes.overview);
                setUsers(usersRes.users || []);
                setRules(rulesRes.rules || []);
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
    }, []);

    async function handleUserUpdate(userId, updates) {
        setError('');
        setMessage('');
        try {
            const data = await apiRequest(`/admin/users/${userId}`, {
                method: 'PATCH',
                body: JSON.stringify(updates)
            });
            setUsers((prev) => prev.map((u) => (u._id === userId ? data.user : u)));
            setMessage('User updated successfully.');
        } catch (err) {
            setError(err.message);
        }
    }

    async function handleToggleRule(rule) {
        setError('');
        setMessage('');
        try {
            const data = await apiRequest(`/admin/scan-rules/${rule._id}`, {
                method: 'PATCH',
                body: JSON.stringify({ is_enabled: !rule.is_enabled })
            });
            setRules((prev) => prev.map((r) => (r._id === rule._id ? data.rule : r)));
            setMessage(`Rule ${data.rule.rule_code} updated.`);
        } catch (err) {
            setError(err.message);
        }
    }

    async function handleCreateRule(e) {
        e.preventDefault();
        setError('');
        setMessage('');
        try {
            const data = await apiRequest('/admin/scan-rules', {
                method: 'POST',
                body: JSON.stringify(newRule)
            });
            setRules((prev) => [...prev, data.rule]);
            setNewRule({
                rule_code: '',
                rule_name: '',
                language: 'javascript',
                category: 'Unsafe Code Execution',
                pattern: '',
                severity: 'Medium',
                description: '',
                remediation: ''
            });
            setMessage(`Rule ${data.rule.rule_code} created.`);
        } catch (err) {
            setError(err.message);
        }
    }

    if (loading) {
        return <div className="max-w-7xl mx-auto p-6 text-slate-600">Loading admin console...</div>;
    }

    return (
        <div className="max-w-7xl mx-auto p-6 space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900">Admin Console</h1>
                <p className="text-sm text-slate-600">
                    Manage user accounts, RBAC roles, and static analysis scan rules.
                </p>
            </div>

            {overview && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
                    <div className="bg-white p-4 rounded-xl border border-slate-200">
                        <div className="text-xs text-slate-500">Users</div>
                        <div className="text-2xl font-bold text-slate-900">{overview.totalUsers}</div>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200">
                        <div className="text-xs text-slate-500">Projects</div>
                        <div className="text-2xl font-bold text-slate-900">{overview.totalProjects}</div>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200">
                        <div className="text-xs text-slate-500">Scans</div>
                        <div className="text-2xl font-bold text-slate-900">{overview.totalScans}</div>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200">
                        <div className="text-xs text-slate-500">Findings</div>
                        <div className="text-2xl font-bold text-slate-900">{overview.totalVulnerabilities}</div>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200">
                        <div className="text-xs text-slate-500">Active Rules</div>
                        <div className="text-2xl font-bold text-cyan-700">{overview.enabledRules}</div>
                    </div>
                </div>
            )}

            {error && <AlertBox type="error">{error}</AlertBox>}
            {message && <AlertBox type="success">{message}</AlertBox>}

            <div className="flex gap-2 border-b border-slate-200">
                <button
                    type="button"
                    onClick={() => setActiveTab('users')}
                    className={`px-4 py-2 text-sm font-medium border-b-2 cursor-pointer ${
                        activeTab === 'users'
                            ? 'border-slate-900 text-slate-900'
                            : 'border-transparent text-slate-500'
                    }`}
                >
                    Users & Roles ({users.length})
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('rules')}
                    className={`px-4 py-2 text-sm font-medium border-b-2 cursor-pointer ${
                        activeTab === 'rules'
                            ? 'border-slate-900 text-slate-900'
                            : 'border-transparent text-slate-500'
                    }`}
                >
                    Scan Rules ({rules.length})
                </button>
            </div>

            {activeTab === 'users' && (
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 text-slate-600">
                                <th className="py-2.5 pr-4">Name</th>
                                <th className="py-2.5 pr-4">Email</th>
                                <th className="py-2.5 pr-4">Role</th>
                                <th className="py-2.5 pr-4">Status</th>
                                <th className="py-2.5">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map((u) => (
                                <tr key={u._id} className="border-b border-slate-100">
                                    <td className="py-3 pr-4 font-medium text-slate-900">{u.name}</td>
                                    <td className="py-3 pr-4 text-slate-600">{u.email}</td>
                                    <td className="py-3 pr-4">
                                        <select
                                            value={u.role}
                                            onChange={(e) => handleUserUpdate(u._id, { role: e.target.value })}
                                            className="px-2 py-1 border border-slate-300 rounded text-xs"
                                        >
                                            <option value="developer">developer</option>
                                            <option value="analyst">analyst</option>
                                            <option value="admin">admin</option>
                                        </select>
                                    </td>
                                    <td className="py-3 pr-4">
                                        <span
                                            className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                                                u.is_active
                                                    ? 'bg-emerald-100 text-emerald-800'
                                                    : 'bg-rose-100 text-rose-700'
                                            }`}
                                        >
                                            {u.is_active ? 'Active' : 'Disabled'}
                                        </span>
                                    </td>
                                    <td className="py-3">
                                        <button
                                            type="button"
                                            onClick={() => handleUserUpdate(u._id, { is_active: !u.is_active })}
                                            className="text-xs font-medium text-cyan-700 hover:underline cursor-pointer"
                                        >
                                            {u.is_active ? 'Deactivate' : 'Activate'}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {activeTab === 'rules' && (
                <div className="space-y-6">
                    <form
                        onSubmit={handleCreateRule}
                        className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4"
                    >
                        <h2 className="text-base font-semibold text-slate-800">Add Custom Scan Rule</h2>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <input
                                type="text"
                                placeholder="Rule Code (e.g. SEC-JS-010)"
                                value={newRule.rule_code}
                                onChange={(e) => setNewRule({ ...newRule, rule_code: e.target.value })}
                                required
                                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                            />
                            <input
                                type="text"
                                placeholder="Rule Name"
                                value={newRule.rule_name}
                                onChange={(e) => setNewRule({ ...newRule, rule_name: e.target.value })}
                                required
                                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                            />
                            <select
                                value={newRule.language}
                                onChange={(e) => setNewRule({ ...newRule, language: e.target.value })}
                                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                            >
                                <option value="all">all</option>
                                <option value="javascript">javascript</option>
                                <option value="typescript">typescript</option>
                                <option value="python">python</option>
                                <option value="java">java</option>
                                <option value="php">php</option>
                            </select>
                            <input
                                type="text"
                                placeholder="Category"
                                value={newRule.category}
                                onChange={(e) => setNewRule({ ...newRule, category: e.target.value })}
                                required
                                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                            />
                            <select
                                value={newRule.severity}
                                onChange={(e) => setNewRule({ ...newRule, severity: e.target.value })}
                                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                            >
                                <option value="Critical">Critical</option>
                                <option value="High">High</option>
                                <option value="Medium">Medium</option>
                                <option value="Low">Low</option>
                            </select>
                            <input
                                type="text"
                                placeholder="Regex Pattern"
                                value={newRule.pattern}
                                onChange={(e) => setNewRule({ ...newRule, pattern: e.target.value })}
                                required
                                className="px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
                            />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <input
                                type="text"
                                placeholder="Description"
                                value={newRule.description}
                                onChange={(e) => setNewRule({ ...newRule, description: e.target.value })}
                                required
                                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                            />
                            <input
                                type="text"
                                placeholder="Remediation guidance"
                                value={newRule.remediation}
                                onChange={(e) => setNewRule({ ...newRule, remediation: e.target.value })}
                                required
                                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                            />
                        </div>
                        <button
                            type="submit"
                            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg cursor-pointer"
                        >
                            Create Rule
                        </button>
                    </form>

                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 text-slate-600">
                                    <th className="py-2.5 pr-4">Code</th>
                                    <th className="py-2.5 pr-4">Rule Name</th>
                                    <th className="py-2.5 pr-4">Language</th>
                                    <th className="py-2.5 pr-4">Severity</th>
                                    <th className="py-2.5 pr-4">State</th>
                                    <th className="py-2.5">Toggle</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rules.map((rule) => (
                                    <tr key={rule._id} className="border-b border-slate-100">
                                        <td className="py-3 pr-4 font-mono text-xs font-semibold text-slate-800">
                                            {rule.rule_code}
                                        </td>
                                        <td className="py-3 pr-4">
                                            <div className="font-medium text-slate-900">{rule.rule_name}</div>
                                            <div className="text-xs text-slate-500">{rule.category}</div>
                                        </td>
                                        <td className="py-3 pr-4 text-slate-600">{rule.language}</td>
                                        <td className="py-3 pr-4">
                                            <SeverityBadge severity={rule.severity} />
                                        </td>
                                        <td className="py-3 pr-4">
                                            <span
                                                className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                                                    rule.is_enabled
                                                        ? 'bg-emerald-100 text-emerald-800'
                                                        : 'bg-slate-100 text-slate-600'
                                                }`}
                                            >
                                                {rule.is_enabled ? 'Enabled' : 'Disabled'}
                                            </span>
                                        </td>
                                        <td className="py-3">
                                            <button
                                                type="button"
                                                onClick={() => handleToggleRule(rule)}
                                                className="text-xs font-medium text-cyan-700 hover:underline cursor-pointer"
                                            >
                                                {rule.is_enabled ? 'Disable' : 'Enable'}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Admin;
