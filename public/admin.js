const API_URL = '/api/admin';

let allUsers = [];

// Toast System
const showToast = (message, type = 'success') => {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    let icon = 'fa-check-circle';
    if (type === 'error') icon = 'fa-exclamation-circle';
    if (type === 'warning') icon = 'fa-exclamation-triangle';

    toast.innerHTML = `
        <i class="fas ${icon}"></i>
        <div class="toast-content">${message}</div>
        <div class="toast-progress"></div>
    `;

    container.appendChild(toast);

    // Auto remove
    setTimeout(() => {
        toast.classList.add('fade-out');
        setTimeout(() => toast.remove(), 400);
    }, 4000);
};

// Check admin auth
const checkAdminAuth = () => {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = '/auth.html';
        return false;
    }
    return true;
};

// Initialize
const init = async () => {
    if (!checkAdminAuth()) return;
    await loadUsers();
};

// Load all users
const loadUsers = async () => {
    try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_URL}/users`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await res.json();

        if (data.success) {
            allUsers = data.users;
            displayUsers(allUsers);
            updateStats();
        } else {
            showToast(data.message, 'error');
        }
    } catch (error) {
        console.error('Load users error:', error);
        document.getElementById('usersTableBody').innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>کێشەیەک لە بارکردنی زانیارییەکان هەیە</p>
                </td>
            </tr>
        `;
    }
};

// Display users in table
const displayUsers = (users) => {
    const tbody = document.getElementById('usersTableBody');
    tbody.innerHTML = ''; // CLEAR TABLE FIRST

    if (users.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">
                    <i class="fas fa-users-slash"></i>
                    <p>هیچ بەکارهێنەرێک نەدۆزرایەوە</p>
                </td>
            </tr>
        `;
        return;
    }

    users.forEach(user => {
        const tr = document.createElement('tr');
        const userAvatar = user.avatar || 'https://cdn-icons-png.flaticon.com/512/149/149071.png';
        tr.innerHTML = `
            <td>#${user.id}</td>
            <td>
                <div style="display: flex; align-items: center; gap: 12px;">
                    <div style="width: 35px; height: 35px; border-radius: 50%; background: url(${userAvatar}) center/cover no-repeat; border: 1px solid rgba(255,255,255,0.1);"></div>
                    <strong>${user.name || 'بەکارهێنەر'}</strong>
                </div>
            </td>
            <td>${user.email}</td>
            <td>
                <span class="status-badge ${user.is_verified ? 'status-verified' : 'status-pending'}">
                    ${user.is_verified ? 'چالاککراو' : 'چاوەڕوان'}
                </span>
            </td>
            <td>${new Date(user.created_at).toLocaleDateString()}</td>
            <td>
                <div style="display: flex; gap: 8px;">
                    ${!user.is_verified ?
                `<button class="btn-action btn-verify" onclick="verifyUser(${user.id})" title="چالاککردن"><i class="fas fa-check"></i></button>` : ''
            }
                    <button class="btn-action btn-reset" onclick="openResetModal(${user.id}, '${user.email}')" title="گۆڕینی پاسۆرد"><i class="fas fa-key"></i></button>
                    ${user.role !== 'admin' ?
                `<button class="btn-action btn-delete" onclick="deleteUser(${user.id}, '${user.email}')" title="سڕینەوە"><i class="fas fa-trash-alt"></i></button>` : ''
            }
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
};

/* --- PASSWORD RESET LOGIC --- */
window.openResetModal = (id, email) => {
    document.getElementById('resetUserId').value = id;
    document.getElementById('resetUserInfo').innerText = `ئیمێڵ: ${email}`;
    document.getElementById('newAdminPassword').value = '';

    const modal = document.getElementById('resetModal');
    modal.classList.add('active');
};

window.confirmResetPassword = async () => {
    const userId = document.getElementById('resetUserId').value;
    const newPassword = document.getElementById('newAdminPassword').value;

    if (!newPassword || newPassword.length < 6) {
        return showToast('تکایە پاسۆردێکی گونجاو بنووسە (لانیکەم ٦ پیت)', 'warning');
    }

    try {
        const token = localStorage.getItem('token');
        const res = await fetch(`/api/admin/user-password/${userId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ newPassword })
        });

        const data = await res.json();
        if (data.success) {
            showToast('پاسۆردەکە گۆڕدرا ✅');
            closeModal('resetModal');
        } else {
            showToast(data.message, 'error');
        }
    } catch (error) {
        showToast('هەڵەیەک ڕوویدا', 'error');
    }
};

// Update statistics
const updateStats = () => {
    const total = allUsers.length;
    const verified = allUsers.filter(u => u.is_verified).length;
    const pending = total - verified;
    const today = allUsers.filter(u => {
        const userDate = new Date(u.created_at).toDateString();
        const todayDate = new Date().toDateString();
        return userDate === todayDate;
    }).length;

    document.getElementById('totalUsers').innerText = total;
    document.getElementById('verifiedUsers').innerText = verified;
    document.getElementById('pendingUsers').innerText = pending;
    document.getElementById('todayUsers').innerText = today;
};

// Search users
const searchUsers = () => {
    const query = document.getElementById('searchInput').value.toLowerCase();
    if (!query) {
        displayUsers(allUsers);
        return;
    }
    const filtered = allUsers.filter(user =>
        (user.name && user.name.toLowerCase().includes(query)) ||
        user.email.toLowerCase().includes(query)
    );
    displayUsers(filtered);
};

// Create user
const createUser = async () => {
    const name = document.getElementById('newName').value.trim();
    const email = document.getElementById('newEmail').value.trim();
    const password = document.getElementById('newPassword').value;

    if (!name || !email || !password) return showToast('هەموو خانەکان پڕ بکەرەوە', 'warning');

    try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_URL}/create-user`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ name, email, password })
        });

        const data = await res.json();
        if (data.success) {
            showToast('بەکارهێنەرەکە دروست کرا ✅');
            closeModal('createModal');
            loadUsers();
            // Clear form
            document.getElementById('newName').value = '';
            document.getElementById('newEmail').value = '';
            document.getElementById('newPassword').value = '';
        } else {
            showToast(data.message, 'error');
        }
    } catch (error) {
        showToast('کێشەیەک هەیە', 'error');
    }
};

// Verify user
const verifyUser = async (userId) => {
    if (!confirm('ئایا دڵنیایت لە چالاککردنی ئەم بەکارهێنەرە؟')) return;
    try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_URL}/verify-user/${userId}`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.success) {
            showToast('بەکارهێنەر چالاک کرا');
            loadUsers();
        } else {
            showToast(data.message, 'error');
        }
    } catch (error) {
        showToast('کێشەیەک هەیە', 'error');
    }
};

// Delete user
const deleteUser = async (userId, email) => {
    if (!confirm(`ئایا دڵنیایت لە سڕینەوەی ئەم بەکارهێنەرە؟\n${email}`)) return;
    try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_URL}/delete-user/${userId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.success) {
            showToast('بەکارهێنەر سڕایەوە', 'success');
            loadUsers();
        } else {
            showToast(data.message, 'error');
        }
    } catch (error) {
        showToast('کێشەیەک هەیە', 'error');
    }
};

// Send Notification
const sendNotification = async () => {
    const title = document.getElementById('notifTitle').value.trim();
    const message = document.getElementById('notifMessage').value.trim();

    if (!title || !message) return showToast('تکایە سەردێڕ و ناوەڕۆک بنووسە', 'warning');

    try {
        const token = localStorage.getItem('token');
        const res = await fetch(`/api/notifications/send`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ userId: null, title, message })
        });

        const data = await res.json();
        if (data.success) {
            showToast('ئاگادارکردنەوەکە بە سەرکەوتوویی نێردرا ✅');
            document.getElementById('notifTitle').value = '';
            document.getElementById('notifMessage').value = '';
        } else {
            showToast(data.message, 'error');
        }
    } catch (error) {
        showToast('کێشەیەک لە ناردنی ئاگادارکردنەوە هەیە', 'error');
    }
};

// Modal functions
window.openCreateModal = () => document.getElementById('createModal').classList.add('active');
window.closeModal = (id) => document.getElementById(id).classList.remove('active');

// Logout
const logout = () => {
    if (confirm('ئایا دڵنیایت بۆ چوونەدەرەوە؟')) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/auth.html';
    }
};

// Close on outside click
window.onclick = (e) => {
    if (e.target.classList.contains('modal')) e.target.classList.remove('active');
};

init();
