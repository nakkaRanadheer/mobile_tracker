// targeted fixes check
const BASE = 'http://localhost:3000/api';

async function run() {
    console.log('\n=== Targeted Bug Checks ===\n');

    // Bug 1: Push location status code (should be 201)
    // First get a real token by registering+login+create device+consent
    const EMAIL = `bug_${Date.now()}@test.com`;
    
    await fetch(`${BASE}/auth/register`, {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ name: 'Bug Test', email: EMAIL, password: 'Password123' })
    });
    
    const loginRes = await fetch(`${BASE}/auth/login`, {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ email: EMAIL, password: 'Password123' })
    });
    const cookie = loginRes.headers.get('set-cookie')?.match(/auth_token=[^;]+/)?.[0] ?? '';
    
    const devRes = await fetch(`${BASE}/devices`, {
        method: 'POST', headers: {'Content-Type':'application/json', Cookie: cookie},
        body: JSON.stringify({ name: 'BugPhone', platform: 'android' })
    });
    const devBody = await devRes.json();
    const deviceId = devBody.data?._id;
    const deviceToken = devBody.data?.token;

    await fetch(`${BASE}/devices/${deviceId}/consent`, {
        method: 'POST', headers: {'Content-Type':'application/json', Cookie: cookie},
        body: JSON.stringify({ granted: true })
    });

    // Now push location with ONLY Authorization header (no cookie)
    const pushRes = await fetch(`${BASE}/location/push`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${deviceToken}`
            // intentionally NO Cookie header
        },
        body: JSON.stringify({ latitude: 28.6139, longitude: 77.2090, accuracy: 15, timestamp: new Date().toISOString() })
    });
    const pushBody = await pushRes.json();
    console.log(`Push location status: ${pushRes.status} (expect 201) → ${pushRes.status === 201 ? '✅ OK' : '❌ FAIL'}`);
    console.log(`  body:`, JSON.stringify(pushBody));

    // Bug 2: Verify OTP with wrong code — should return 400, not 500
    // First send OTP to get an entry in the in-memory store
    const otpRes = await fetch(`${BASE}/phone/send-otp`, {
        method: 'POST', headers: {'Content-Type':'application/json', Cookie: cookie},
        body: JSON.stringify({ phone: '+919800000099' })
    });
    console.log(`\nSend OTP status: ${otpRes.status}`);

    const verifyRes = await fetch(`${BASE}/phone/verify-otp`, {
        method: 'POST', headers: {'Content-Type':'application/json', Cookie: cookie},
        body: JSON.stringify({ phone: '+919800000099', code: '000000' })
    });
    const verifyBody = await verifyRes.json();
    console.log(`Verify OTP (bad code) status: ${verifyRes.status} (expect 400) → ${verifyRes.status === 400 ? '✅ OK' : '❌ FAIL (is 500)'}`);
    console.log(`  body:`, JSON.stringify(verifyBody));

    // Bug 3: Profile update — does it save phone?
    const profileRes = await fetch(`${BASE}/users/profile`, {
        method: 'PATCH', headers: {'Content-Type':'application/json', Cookie: cookie},
        body: JSON.stringify({ name: 'Updated Name', phone: '+919800000099' })
    });
    const profileBody = await profileRes.json();
    console.log(`\nProfile update status: ${profileRes.status} (expect 200) → ${profileRes.status === 200 ? '✅ OK' : '❌ FAIL'}`);
    console.log(`  phone in response: ${profileBody.data?.phone}`);

    // Bug 4: Track by phone — does NotFoundError message look right?
    const trackRes = await fetch(`${BASE}/track?phone=%2B919800000099`, {
        headers: { Cookie: cookie }
    });
    const trackBody = await trackRes.json();
    console.log(`\nTrack (unverified) status: ${trackRes.status} (expect 404) → ${trackRes.status === 404 ? '✅ OK' : '❌ FAIL'}`);
    console.log(`  message: "${trackBody.message}"`);

    // Cleanup
    await fetch(`${BASE}/devices/${deviceId}`, { method: 'DELETE', headers: { Cookie: cookie } });
    console.log('\n=== Done ===\n');
}

run().catch(console.error);
