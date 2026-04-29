// script.js - Student Dashboard Logic
// Depends on api.js being loaded before this file

// Check authentication
document.addEventListener('DOMContentLoaded', async () => {
    if (!requireAuth(['STUDENT'])) return;

    try {
        await loadStudentProfile();
        await loadRecentRequests();
    } catch (error) {
        console.error('Failed to load dashboard data:', error);
    }
});

// Modal state management
function openComplaintModal() {
    document.getElementById('complaintModal').style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function closeComplaintModal() {
    document.getElementById('complaintModal').style.display = 'none';
    document.body.style.overflow = 'auto';
    document.getElementById('complaintForm').reset();
    document.getElementById('complaintFileList').innerHTML = '';
}

async function openHallTransferModal() {
    document.getElementById('hallTransferModal').style.display = 'flex';
    document.body.style.overflow = 'hidden';

    try {
        const hallsResponse = await getAllHalls();
        const profile = await getStudentProfile();
        
        const currentHallSelect = document.getElementById('currentHall');
        if (profile.currentHall) {
            currentHallSelect.innerHTML = `<option value="${profile.currentHall.id}">${profile.currentHall.name}</option>`;
        } else {
            currentHallSelect.innerHTML = `<option value="">Not Assigned</option>`;
        }

        const requestedHallSelect = document.getElementById('requestedHall');
        requestedHallSelect.innerHTML = '<option value="">Select desired hall</option>';
        hallsResponse.forEach(hall => {
            if (!profile.currentHall || hall.id !== profile.currentHall.id) {
                const option = document.createElement('option');
                option.value = hall.id;
                option.textContent = hall.name;
                requestedHallSelect.appendChild(option);
            }
        });
    } catch (e) {
        console.error('Failed to load halls', e);
    }
}

function closeHallTransferModal() {
    document.getElementById('hallTransferModal').style.display = 'none';
    document.body.style.overflow = 'auto';
    document.getElementById('hallTransferForm').reset();
    document.getElementById('hallTransferFileList').innerHTML = '';
}

function openCharacterModal() {
    document.getElementById('characterModal').style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function closeCharacterModal() {
    document.getElementById('characterModal').style.display = 'none';
    document.body.style.overflow = 'auto';
    document.getElementById('characterForm').reset();
    document.getElementById('characterFileList').innerHTML = '';
}

// Profile Modal Functions
function openProfileModal() {
    document.getElementById('profileModal').style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function closeProfileModal() {
    document.getElementById('profileModal').style.display = 'none';
    document.body.style.overflow = 'auto';
    document.getElementById('passwordForm').reset();
    document.getElementById('newPasswordStrength').textContent = '';
}

// Close modal when clicking outside
window.onclick = function(event) {
    const modals = [
        { id: 'complaintModal', closeFn: closeComplaintModal },
        { id: 'hallTransferModal', closeFn: closeHallTransferModal },
        { id: 'characterModal', closeFn: closeCharacterModal },
        { id: 'profileModal', closeFn: closeProfileModal }
    ];

    modals.forEach(modal => {
        const el = document.getElementById(modal.id);
        if (event.target === el) {
            modal.closeFn();
        }
    });
};

// File uploader functionality
function setupFileUpload(inputId, listId) {
    const fileInput = document.getElementById(inputId);
    const fileList = document.getElementById(listId);

    if (fileInput) {
        fileInput.addEventListener('change', function() {
            fileList.innerHTML = '';
            Array.from(this.files).forEach(file => {
                const fileItem = document.createElement('div');
                fileItem.className = 'file-item';
                fileItem.innerHTML = `
                    <span class="file-name">📄 ${file.name}</span>
                    <span class="file-size">${(file.size / 1024).toFixed(2)} KB</span>
                `;
                fileList.appendChild(fileItem);
            });
        });
    }
}

setupFileUpload('complaintAttachment', 'complaintFileList');
setupFileUpload('hallTransferAttachment', 'hallTransferFileList');
setupFileUpload('characterAttachment', 'characterFileList');

// Dashboard Data Loading
async function loadStudentProfile() {
    const profile = await getStudentProfile();
    const user = profile.user;

    // Update Header
    const headerTitle = document.querySelector('.header-content h1');
    if (headerTitle) {
        headerTitle.innerHTML = `Welcome Back, ${user.name.split(' ')[0]}! 👋`;
    }

    // Update Profile Modal
    document.querySelector('.profile-info h3').textContent = user.name;
    document.querySelector('.student-id').textContent = `Student ID: ${profile.studentId}`;
    document.querySelector('.student-email').textContent = `Email: ${user.email}`;

    const detailItems = document.querySelectorAll('.detail-value');
    if (detailItems.length >= 3) {
        detailItems[0].textContent = profile.currentHall?.name || 'Not Assigned';
        detailItems[1].textContent = profile.department || 'Not Assigned';
        detailItems[2].textContent = `${profile.batch || 'N/A'} Batch`;
    }
}

async function loadRecentRequests() {
    const [complaints, transfers, certs] = await Promise.all([
        getMyComplaints({ limit: 5 }),
        getMyTransferApplications({ limit: 5 }),
        getMyCertificateRequests({ limit: 5 })
    ]);

    const requestsList = document.querySelector('.requests-list');
    if (!requestsList) return;

    requestsList.innerHTML = '';

    // Combine and sort by date
    const allRequests = [
        ...complaints.map(c => ({
            icon: '📋',
            title: `Complaint - ${c.title}`,
            date: new Date(c.createdAt),
            status: c.status,
            type: 'complaint'
        })),
        ...transfers.map(t => ({
            icon: '🏠',
            title: `Hall Transfer Request`,
            date: new Date(t.createdAt),
            status: t.status,
            type: 'transfer'
        })),
        ...certs.map(c => ({
            icon: '🎖️',
            title: `Character Certificate`,
            date: new Date(c.createdAt),
            status: c.status,
            type: 'certificate'
        }))
    ].sort((a, b) => b.date - a.date).slice(0, 5);

    if (allRequests.length === 0) {
        requestsList.innerHTML = '<p style="padding: 1rem; color: #666;">No recent requests found.</p>';
        return;
    }

    allRequests.forEach(req => {
        const statusClass = getStatusColorClass(req.status);
        const html = `
            <div class="request-item">
                <div class="request-icon">${req.icon}</div>
                <div class="request-info">
                    <h4>${req.title}</h4>
                    <p>Submitted on: ${req.date.toLocaleDateString()}</p>
                </div>
                <div class="request-status ${statusClass}">${formatStatus(req.status)}</div>
            </div>
        `;
        requestsList.insertAdjacentHTML('beforeend', html);
    });
}

function getStatusColorClass(status) {
    status = status.toLowerCase();
    if (status.includes('approve') || status.includes('resolve') || status.includes('issue')) return 'completed';
    if (status.includes('reject') || status.includes('cancel')) return 'rejected';
    return 'pending';
}

function formatStatus(status) {
    return status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

// Form Submission Handlers
document.getElementById('complaintForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    const btn = this.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Submitting...';

    try {
        const category = document.getElementById('complaintType').value;
        const title = document.getElementById('complaintTitle').value;
        const description = document.getElementById('complaintDetails').value;

        // In a real app, handle file uploads here via api.uploadFile
        // For now, submit the textual data
        const complaint = await createComplaint({ title, category, description });
        
        // Handle file uploads
        const fileInput = document.getElementById('complaintAttachment');
        if (fileInput && fileInput.files.length > 0) {
            for (let i = 0; i < fileInput.files.length; i++) {
                const formData = new FormData();
                formData.append('file', fileInput.files[i]);
                formData.append('complaintId', complaint.id);
                try {
                    await uploadFile(formData);
                } catch (err) {
                    console.error('Failed to upload attachment', err);
                }
            }
        }
        
        alert('✅ Complaint submitted successfully!');
        closeComplaintModal();
        await loadRecentRequests(); // Refresh list
    } catch (error) {
        alert('❌ Failed to submit complaint: ' + error.message);
    } finally {
        btn.disabled = false;
        btn.textContent = 'Submit Complaint';
    }
});

document.getElementById('hallTransferForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    const btn = this.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Submitting...';

    try {
        const targetHallId = document.getElementById('requestedHall').value;
        if (!targetHallId) {
            throw new Error('Please select a target hall');
        }

        const reason = document.getElementById('transferReason').value;

        const transfer = await createHallTransferApplication(targetHallId, reason);
        
        // Handle file uploads
        const fileInput = document.getElementById('hallTransferAttachment');
        if (fileInput && fileInput.files.length > 0) {
            for (let i = 0; i < fileInput.files.length; i++) {
                const formData = new FormData();
                formData.append('file', fileInput.files[i]);
                formData.append('hallTransferApplicationId', transfer.id);
                try {
                    await uploadFile(formData);
                } catch (err) {
                    console.error('Failed to upload attachment', err);
                }
            }
        }
        
        alert('✅ Hall transfer request submitted!');
        closeHallTransferModal();
        await loadRecentRequests(); // Refresh list
    } catch (error) {
        alert('❌ Failed to submit transfer: ' + error.message);
    } finally {
        btn.disabled = false;
        btn.textContent = 'Submit Request';
    }
});

document.getElementById('characterForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    const btn = this.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Submitting...';

    try {
        const purpose = document.getElementById('certificateReason').value;
        const description = document.getElementById('certificateDetails').value;

        const cert = await createCertificateRequest(purpose, description);
        
        // Handle file uploads
        const fileInput = document.getElementById('characterAttachment');
        if (fileInput && fileInput.files.length > 0) {
            for (let i = 0; i < fileInput.files.length; i++) {
                const formData = new FormData();
                formData.append('file', fileInput.files[i]);
                formData.append('certificateRequestId', cert.id);
                try {
                    await uploadFile(formData);
                } catch (err) {
                    console.error('Failed to upload attachment', err);
                    alert('❌ Failed to upload document: ' + err.message);
                }
            }
        }
        
        alert('✅ Character certificate request submitted!');
        closeCharacterModal();
        await loadRecentRequests(); // Refresh list
    } catch (error) {
        alert('❌ Failed to submit certificate request: ' + error.message);
    } finally {
        btn.disabled = false;
        btn.textContent = 'Request Certificate';
    }
});

// Password form submission
document.getElementById('passwordForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmNewPassword').value;
    const currentPassword = document.getElementById('currentPassword').value;

    if (newPassword !== confirmPassword) {
        alert('❌ Passwords do not match!');
        return;
    }

    try {
        await changePassword(currentPassword, newPassword, confirmPassword);
        alert('✅ Password changed successfully!');
        closeProfileModal();
    } catch (error) {
        alert('❌ Failed to change password: ' + error.message);
    }
});

// Logout function
async function handleLogout() {
    try {
        await logout(); // Calls api.js logout
        window.location.href = 'login.html';
    } catch (error) {
        // Fallback
        clearAuth();
        window.location.href = 'login.html';
    }
}

// Attach logout to the button in nav
document.addEventListener('DOMContentLoaded', () => {
    const logoutBtn = document.querySelector('.btn-register'); // Logout button has this class in dashboard
    if (logoutBtn) {
        logoutBtn.onclick = handleLogout;
    }
});