const API_URL = '/api/auth';

// Show/hide forms
function showForm(formId) {
    document.getElementById('loginForm').classList.add('hidden');
    document.getElementById('registerForm').classList.add('hidden');
    document.getElementById('otpForm').classList.add('hidden');

    document.getElementById(`${formId}Form`).classList.remove('hidden');
}

// Show loading state
function setLoading(buttonId, isLoading) {
    const button = document.getElementById(buttonId);
    if (isLoading) {
        button.disabled = true;
        button.style.opacity = '0.6';
        button.textContent = 'چاوەڕێ بکە...';
    } else {
        button.disabled = false;
        button.style.opacity = '1';
    }
}

// LOGIN
document.getElementById('loginBtn').onclick = async () => {
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    if (!email || !password) {
        return alert('تکایە ئیمێڵ و وشەی تێنەپەڕ بنووسە');
    }

    setLoading('loginBtn', true);

    try {
        const res = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await res.json();

        if (data.success) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            window.location.href = '/';
        } else {
            alert(data.message);
        }
    } catch (error) {
        console.error('Login error:', error);
        alert('کێشەیەک لە پەیوەندی سێرڤەر هەیە. دڵنیابە کە سێرڤەرەکە کار دەکات.');
    } finally {
        setLoading('loginBtn', false);
        document.getElementById('loginBtn').textContent = 'چوونەژوورەوە';
    }
};

// REGISTER
document.getElementById('regBtn').onclick = async () => {
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;

    if (!name || !email || !password) {
        return alert('تکایە هەموو خانەکان پڕ بکەرەوە');
    }

    if (password.length < 6) {
        return alert('وشەی تێنەپەڕ دەبێت لانیکەم ٦ پیت بێت');
    }

    setLoading('regBtn', true);

    try {
        const res = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password })
        });

        const data = await res.json();

        if (data.success) {
            sessionStorage.setItem('pendingEmail', email);
            showForm('otp');
            alert(data.message);
        } else {
            alert(data.message);
        }
    } catch (error) {
        console.error('Register error:', error);
        alert('کێشەیەک لە پەیوەندی سێرڤەر هەیە');
    } finally {
        setLoading('regBtn', false);
        document.getElementById('regBtn').textContent = 'تۆمارکردن';
    }
};

// VERIFY OTP
document.getElementById('verifyBtn').onclick = async () => {
    const otp = document.getElementById('otpCode').value.trim();
    const email = sessionStorage.getItem('pendingEmail');

    if (!email) {
        return alert('ئیمێڵەکەت نەدۆزرایەوە. تکایە دووبارە تۆمار بکە');
    }

    if (!otp || otp.length !== 6) {
        return alert('تکایە کۆدی ٦ ژمارەیی بنووسە');
    }

    setLoading('verifyBtn', true);

    try {
        const res = await fetch(`${API_URL}/verify-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, otp })
        });

        const data = await res.json();

        if (data.success) {
            sessionStorage.removeItem('pendingEmail');
            alert(data.message);
            showForm('login');
        } else {
            alert(data.message);
        }
    } catch (error) {
        console.error('Verify error:', error);
        alert('کێشەیەک لە پەیوەندی سێرڤەر هەیە');
    } finally {
        setLoading('verifyBtn', false);
        document.getElementById('verifyBtn').textContent = 'دڵنیابوونەوە';
    }
};

// RESEND OTP
document.getElementById('resendBtn').onclick = async () => {
    const email = sessionStorage.getItem('pendingEmail');

    if (!email) {
        return alert('هەڵەیەک ڕوویدا. تکایە دووبارە تۆمار بکە');
    }

    try {
        const res = await fetch(`${API_URL}/resend-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email })
        });

        const data = await res.json();
        alert(data.message);
    } catch (error) {
        console.error('Resend error:', error);
        alert('کێشەیەک لە پەیوەندی سێرڤەر هەیە');
    }
};

// Auto-focus on OTP input
document.getElementById('otpCode').addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/[^0-9]/g, '').slice(0, 6);
});

// Enter key support
document.getElementById('loginEmail').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') document.getElementById('loginPassword').focus();
});

document.getElementById('loginPassword').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') document.getElementById('loginBtn').click();
});

document.getElementById('regPassword').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') document.getElementById('regBtn').click();
});

document.getElementById('otpCode').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') document.getElementById('verifyBtn').click();
});
