import React, { useContext, useEffect, useState } from 'react';
import { apiRequest, API_BASE_URL } from '../services/api';
import { AuthContext } from '../context/AuthContext';

function Profile() {
    const { setUser } = useContext(AuthContext);

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        role: '',
        phone: '',
        organization: '',
        designation: '',
        profile_image: ''
    });
    const [avatarFile, setAvatarFile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        async function fetchProfile() {
            try {
                const data = await apiRequest('/users/profile');
                setFormData({
                    name: data.user?.name || '',
                    email: data.user?.email || '',
                    role: data.user?.role || '',
                    phone: data.profile?.phone || '',
                    organization: data.profile?.organization || '',
                    designation: data.profile?.designation || '',
                    profile_image: data.profile?.profile_image || ''
                });
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }
        fetchProfile();
    }, []);

    function handleChange(e) {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setError('');
        setSuccess('');
        setSaving(true);

        try {
            const payload = new FormData();
            payload.append('name', formData.name);
            payload.append('phone', formData.phone);
            payload.append('organization', formData.organization);
            payload.append('designation', formData.designation);
            if (avatarFile) {
                payload.append('profile_image', avatarFile);
            }

            const data = await apiRequest('/users/profile', {
                method: 'PUT',
                body: payload
            });

            setUser(data.user);
            setFormData((prev) => ({
                ...prev,
                profile_image: data.profile?.profile_image || prev.profile_image
            }));
            setAvatarFile(null);
            setSuccess('Profile updated successfully.');
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    }

    if (loading) {
        return <div className="max-w-3xl mx-auto p-6 text-slate-600">Loading profile...</div>;
    }

    const avatarSrc = formData.profile_image
        ? `${API_BASE_URL.replace(/\/api$/, '')}${formData.profile_image}`
        : '';

    return (
        <div className="max-w-3xl mx-auto p-6">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6">
                <div className="flex items-center gap-4">
                    {avatarSrc ? (
                        <img
                            src={avatarSrc}
                            alt={formData.name}
                            className="w-16 h-16 rounded-full object-cover border border-slate-300"
                        />
                    ) : (
                        <div className="w-16 h-16 rounded-full bg-slate-200 flex items-center justify-center text-xl font-bold text-slate-600">
                            {formData.name ? formData.name.charAt(0).toUpperCase() : 'U'}
                        </div>
                    )}
                    <div>
                        <h1 className="text-xl font-bold text-slate-900">{formData.name}</h1>
                        <p className="text-sm text-slate-500">
                            {formData.email} · <span className="uppercase font-medium">{formData.role}</span>
                        </p>
                    </div>
                </div>

                {error && (
                    <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-sm">
                        {error}
                    </div>
                )}
                {success && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-sm">
                        {success}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                required
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                            <input
                                type="text"
                                name="phone"
                                value={formData.phone}
                                onChange={handleChange}
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Organization</label>
                            <input
                                type="text"
                                name="organization"
                                value={formData.organization}
                                onChange={handleChange}
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Designation</label>
                            <input
                                type="text"
                                name="designation"
                                value={formData.designation}
                                onChange={handleChange}
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                            Profile Image (PNG / JPG / WebP, max 2 MB)
                        </label>
                        <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
                            className="w-full text-sm text-slate-600"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={saving}
                        className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg disabled:opacity-60 cursor-pointer"
                    >
                        {saving ? 'Saving...' : 'Update Profile'}
                    </button>
                </form>
            </div>
        </div>
    );
}

export default Profile;
