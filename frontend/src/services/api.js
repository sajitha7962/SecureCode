const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function getStoredToken() {
    return localStorage.getItem('securecode_token') || '';
}

function getHeaders(isFormData = false) {
    const headers = {};
    const token = getStoredToken();
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }
    if (!isFormData) {
        headers['Content-Type'] = 'application/json';
    }
    return headers;
}

async function apiRequest(endpoint, options = {}) {
    const isFormData = options.body instanceof FormData;
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: options.method || 'GET',
        headers: {
            ...getHeaders(isFormData),
            ...(options.headers || {})
        },
        credentials: 'include',
        body: options.body
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.message || 'Request failed');
    }
    return data;
}

function uploadWithProgress(endpoint, formData, onProgress) {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', `${API_BASE_URL}${endpoint}`);
        xhr.withCredentials = true;

        const token = getStoredToken();
        if (token) {
            xhr.setRequestHeader('Authorization', `Bearer ${token}`);
        }

        xhr.upload.onprogress = (event) => {
            if (event.lengthComputable && typeof onProgress === 'function') {
                const percent = Math.round((event.loaded / event.total) * 100);
                onProgress(percent);
            }
        };

        xhr.onload = () => {
            let parsed = {};
            try {
                parsed = JSON.parse(xhr.responseText || '{}');
            } catch {
                parsed = {};
            }

            if (xhr.status >= 200 && xhr.status < 300) {
                resolve(parsed);
            } else {
                reject(new Error(parsed.message || 'Upload failed'));
            }
        };

        xhr.onerror = () => {
            reject(new Error('Network error while uploading file'));
        };

        xhr.send(formData);
    });
}

async function downloadReportFile(reportId, fallbackName) {
    const token = getStoredToken();
    const response = await fetch(`${API_BASE_URL}/reports/${reportId}/download`, {
        method: 'GET',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: 'include'
    });

    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.message || 'Unable to download report');
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fallbackName || 'security-report';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
}

export {
    API_BASE_URL,
    apiRequest,
    uploadWithProgress,
    downloadReportFile
};
