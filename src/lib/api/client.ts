import axios from 'axios';

const api = axios.create({
    baseURL: '/api',
    headers: { 'Content-Type': 'application/json' },
    withCredentials: true, // send HttpOnly cookies
    timeout: 15_000,
});

// Dispatch a custom event that AuthGuard/providers can listen to for 401 redirects
// This avoids ESLint's no-location-assign-relative-destination rule
api.interceptors.response.use(
    (res) => res,
    (error) => {
        if (error.response?.status === 401 && typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('auth:unauthorized'));
        }
        return Promise.reject(error);
    }
);

export default api;
