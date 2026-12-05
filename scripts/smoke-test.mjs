/**
 * Full end-to-end diagnostic test for MobileTracker
 * Tests: auth, devices, location push, phone OTP, phone track
 */
const BASE = 'http://localhost:3000/api';
const EMAIL = `diag_${Date.now()}@test.com`;
const PASS = 'Password123';
const PHONE = '+919800000001';

let authCookie = '';
let deviceId = '';
let deviceToken = '';

const log = (step, ok, detail = '') =>
    console.log(`${ok ? '✅' : '❌'} [${step}] ${detail}`);

async function req(method, path, body, extraHeaders = {}) {
    const opts = {
        method,
        headers: {
            'Content-Type': 'application/json',
            ...(authCookie ? { Cookie: authCookie } : {}),
            ...extraHeaders,
        },
    };
    if (body) opts.body = JSON.stringify(body);
    const r = await fetch(`${BASE}${path}`, opts);
    const json = await r.json().catch(() => ({}));
    return { status: r.status, body: json, headers: r.headers };
}

async function run() {
    console.log('\n════════ MobileTracker Full Diagnostic ════════\n');

    // 1. Health
    try {
        const h = await req('GET', '/health');
        log('Health', h.status === 200, `db=${h.body.db}`);
    } catch (e) { log('Health', false, e.message); }

    // 2. Register
    try {
        const r = await req('POST', '/auth/register', { name: 'Diag User', email: EMAIL, password: PASS });
        log('Register', r.status === 201, `status=${r.status} msg="${r.body.message}"`);
    } catch (e) { log('Register', false, e.message); }

    // 3. Login
    try {
        const r = await req('POST', '/auth/login', { email: EMAIL, password: PASS });
        const rawCookie = r.headers.get('set-cookie') ?? '';
        const match = rawCookie.match(/auth_token=[^;]+/);
        authCookie = match ? match[0] : '';
        log('Login', r.status === 200 && !!authCookie, `token=${authCookie ? 'present' : 'MISSING'}`);
    } catch (e) { log('Login', false, e.message); }

    // 4. /me
    try {
        const r = await req('GET', '/auth/me');
        log('/me', r.status === 200, `email=${r.body.data?.email}`);
    } catch (e) { log('/me', false, e.message); }

    // 5. Create device
    try {
        const r = await req('POST', '/devices', { name: 'Diag Phone', platform: 'android' });
        deviceId = r.body.data?._id ?? '';
        deviceToken = r.body.data?.token ?? '';
        log('Create device', r.status === 201 && !!deviceId, `id=${deviceId?.slice(0,8)} token=${deviceToken?.slice(0,8)}…`);
    } catch (e) { log('Create device', false, e.message); }

    // 6. List devices
    try {
        const r = await req('GET', '/devices');
        log('List devices', r.status === 200, `count=${r.body.data?.length}`);
    } catch (e) { log('List devices', false, e.message); }

    // 7. Grant consent
    try {
        const r = await req('POST', `/devices/${deviceId}/consent`, { granted: true });
        log('Grant consent', r.status === 200, `consentGranted=${r.body.data?.consentGranted}`);
    } catch (e) { log('Grant consent', false, e.message); }

    // 8. Push location (uses Bearer token, NOT cookie)
    try {
        const r = await req('POST', '/location/push',
            { latitude: 28.6139, longitude: 77.2090, accuracy: 15, timestamp: new Date().toISOString() },
            { Authorization: `Bearer ${deviceToken}`, Cookie: '' }
        );
        log('Push location', r.status === 201, `lat=${r.body.data?.latitude}`);
    } catch (e) { log('Push location', false, e.message); }

    // 9. Get last location
    try {
        const r = await req('GET', `/devices/${deviceId}/location`);
        log('Last location', r.status === 200, `lat=${r.body.data?.latitude}`);
    } catch (e) { log('Last location', false, e.message); }

    // 10. Location history
    try {
        const r = await req('GET', `/location/history?deviceId=${deviceId}&limit=5`);
        log('History', r.status === 200, `count=${r.body.data?.length}`);
    } catch (e) { log('History', false, e.message); }

    // 11. Send OTP (dev mode — just prints to console)
    try {
        const r = await req('POST', '/phone/send-otp', { phone: PHONE });
        log('Send OTP', r.status === 200, `msg="${r.body.message}"`);
    } catch (e) { log('Send OTP', false, e.message); }

    // 12. Track by phone — should fail (phone not yet verified) → 403 Forbidden
    try {
        const r = await req('GET', `/track?phone=${encodeURIComponent(PHONE)}`);
        log('Track (unverified) → expect 403', r.status === 403, `status=${r.status} msg="${r.body.message}"`);
    } catch (e) { log('Track (unverified)', false, e.message); }

    // 13. Update profile — save phone number to user record
    try {
        const r = await req('PATCH', '/users/profile', { phone: PHONE });
        log('Update profile phone', r.status === 200, `phone=${r.body.data?.phone}`);
    } catch (e) { log('Update profile phone', false, e.message); }

    // 14. Track by phone — still unverified, should still 403
    try {
        const r = await req('GET', `/track?phone=${encodeURIComponent(PHONE)}`);
        log('Track (saved, unverified) → expect 403', r.status === 403, `status=${r.status}`);
    } catch (e) { log('Track (saved,unverified)', false, e.message); }

    // 15. Directly mark phone verified in DB via verify-otp
    // We need the OTP code from the server log — but we can read it from the in-memory store
    // by using the verify endpoint with wrong code first to confirm route works
    try {
        const r = await req('POST', '/phone/verify-otp', { phone: PHONE, code: '000000' });
        log('Verify OTP (bad code) → expect error', r.status !== 200, `status=${r.status} msg="${r.body.message}"`);
    } catch (e) { log('Verify OTP (bad code)', false, e.message); }

    // 16. Update profile
    try {
        const r = await req('PATCH', '/users/profile', { name: 'Diag Updated' });
        log('Update name', r.status === 200, `name=${r.body.data?.name}`);
    } catch (e) { log('Update name', false, e.message); }

    // 17. Delete device (cleanup)
    try {
        const r = await req('DELETE', `/devices/${deviceId}`);
        log('Delete device', r.status === 200, '');
    } catch (e) { log('Delete device', false, e.message); }

    // 18. Page routes
    for (const [name, url] of [
        ['Login page', 'http://localhost:3000/login'],
        ['Register page', 'http://localhost:3000/register'],
        ['Phone Track page', 'http://localhost:3000/phone-track'],
        ['Dashboard (redirect)', 'http://localhost:3000/dashboard'],
    ]) {
        try {
            const r = await fetch(url, { redirect: 'manual' });
            log(`Page: ${name}`, r.status < 500, `HTTP ${r.status}`);
        } catch (e) { log(`Page: ${name}`, false, e.message); }
    }

    console.log('\n════════════════════════════════════════════\n');
}

run().catch(console.error);
