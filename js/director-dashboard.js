// director-dashboard.js
// Depends on api.js being loaded before this file

let allComplaints = [];
let allTransfers = [];
let allCertificates = [];

let pendingCertificates = [];
let escalatedComplaints = [];

document.addEventListener('DOMContentLoaded', async () => {
    if (!requireAuth(['DIRECTOR', 'ADMIN'])) return;

    try {
        await loadDashboardData();
        
        // Setup logout
        const logoutBtn = document.querySelector('.btn-logout');
        if (logoutBtn) {
            logoutBtn.onclick = handleLogout;
        }
    } catch (error) {
        console.error('Failed to load Director dashboard:', error);
    }
});

async function loadDashboardData() {
    try {
        const [complaintsData, transfersData, certsData] = await Promise.all([
            getAllComplaints(),
            getAllTransferApplications(),
            getAllCertificateRequests()
        ]);
        
        allComplaints = complaintsData.items || complaintsData;
        allTransfers = transfersData.items || transfersData;
        allCertificates = certsData.items || certsData;

        pendingCertificates = allCertificates.filter(c => c.status === 'DOCUMENTS_VERIFIED');
        escalatedComplaints = allComplaints.filter(c => c.status === 'FORWARDED');

        renderCertificatesQueue();
        renderComplaintsQueue();
        updateStats();
        renderDecisionLog();
    } catch (error) {
        console.error('Error loading data:', error);
    }
}

// Rendering Lists
function renderComplaintsQueue() {
    const queue = document.getElementById('escalatedComplaintsQueue');
    if (!queue) return;
    
    if (escalatedComplaints.length === 0) {
        queue.innerHTML = '<p class="empty-msg" style="padding: 1.5rem; text-align: center; color: #999;">No escalated complaints pending review.</p>';
        return;
    }
    
    queue.innerHTML = escalatedComplaints.slice(0, 5).map(c => `
        <div class="queue-item" onclick="openFinalDecisionModal('${c.id}')">
            <div class="queue-item-header">
                <span class="queue-ref">#CMP-${c.id.substring(0,6).toUpperCase()}</span>
                <span class="queue-badge" style="background-color: #ff9800; color: white;">Escalated</span>
            </div>
            <p class="queue-student">Student: ${c.student?.user?.name || 'Unknown'}</p>
            <p class="queue-title">${c.title}</p>
            <p class="queue-info">Forwarded for final decision</p>
            <span class="queue-time">${new Date(c.updatedAt).toLocaleDateString()}</span>
        </div>
    `).join('');
}

function renderCertificatesQueue() {
    const queue = document.getElementById('certificatesQueue');
    if (!queue) return;
    
    if (pendingCertificates.length === 0) {
        queue.innerHTML = '<p class="empty-msg" style="padding: 1.5rem; text-align: center; color: #999;">No pending certificates to issue.</p>';
        return;
    }
    
    queue.innerHTML = pendingCertificates.slice(0, 5).map(c => `
        <div class="queue-item" onclick="openCertificateVerificationModal('${c.id}')">
            <div class="queue-item-header">
                <span class="queue-ref">#CERT-${c.id.substring(0,6).toUpperCase()}</span>
                <span class="queue-badge" style="background-color: #4CAF50; color: white;">Ready to Issue</span>
            </div>
            <p class="queue-student">Student: ${c.student?.user?.name || 'Unknown'}</p>
            <p class="queue-title">Character Certificate</p>
            <p class="queue-info">All documents verified ✓</p>
            <span class="queue-time">Verified ${new Date(c.updatedAt).toLocaleDateString()}</span>
        </div>
    `).join('');
}

function updateStats() {
    // Complaints
    document.getElementById('statTotalComplaints').textContent = allComplaints.length;
    document.getElementById('statResolvedComplaints').textContent = allComplaints.filter(c => c.status === 'RESOLVED' || c.status === 'CLOSED').length;
    document.getElementById('statActiveComplaints').textContent = allComplaints.filter(c => !['RESOLVED', 'CLOSED', 'REJECTED'].includes(c.status)).length;

    // Transfers
    document.getElementById('statTotalTransfers').textContent = allTransfers.length;
    document.getElementById('statApprovedTransfers').textContent = allTransfers.filter(t => t.status === 'ROOM_ALLOCATED' || t.status === 'PROVOST_APPROVED').length;
    document.getElementById('statActiveTransfers').textContent = allTransfers.filter(t => !['ROOM_ALLOCATED', 'REJECTED', 'CANCELLED'].includes(t.status)).length;

    // Certificates
    document.getElementById('statTotalCerts').textContent = allCertificates.length;
    document.getElementById('statIssuedCerts').textContent = allCertificates.filter(c => c.status === 'ISSUED').length;
    document.getElementById('statPendingCerts').textContent = pendingCertificates.length;
}

function renderDecisionLog() {
    const tbody = document.getElementById('decisionLogTableBody');
    if (!tbody) return;

    const logItems = [];
    
    allComplaints.forEach(c => {
        if (c.status === 'RESOLVED' || c.status === 'REJECTED') {
            logItems.push({
                ref: `#CMP-${c.id.substring(0,6).toUpperCase()}`,
                type: 'Complaint',
                student: c.student?.user?.name || 'Unknown',
                details: c.title,
                decision: c.status === 'RESOLVED' ? 'Resolved' : 'Rejected',
                decisionClass: c.status === 'RESOLVED' ? 'approved' : 'rejected',
                date: new Date(c.updatedAt)
            });
        }
    });

    allCertificates.forEach(c => {
        if (['DIRECTOR_APPROVED', 'READY', 'ISSUED'].includes(c.status) || c.status === 'REJECTED') {
            logItems.push({
                ref: `#CERT-${c.id.substring(0,6).toUpperCase()}`,
                type: 'Certificate',
                student: c.student?.user?.name || 'Unknown',
                details: c.purpose,
                decision: c.status === 'REJECTED' ? 'Rejected' : 'Approved',
                decisionClass: c.status === 'REJECTED' ? 'rejected' : 'approved',
                date: new Date(c.updatedAt)
            });
        }
    });

    logItems.sort((a, b) => b.date - a.date);

    if (logItems.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 20px; color: #666;">No official decisions logged yet.</td></tr>';
        return;
    }

    tbody.innerHTML = logItems.slice(0, 10).map(item => `
        <tr>
            <td>${item.ref}</td>
            <td>${item.type}</td>
            <td>${item.student}</td>
            <td>${item.details}</td>
            <td class="decision ${item.decisionClass}">${item.decision}</td>
            <td>${item.date.toLocaleDateString()}</td>
        </tr>
    `).join('');
}

// Modals
async function openFinalDecisionModal(id) {
    const complaint = escalatedComplaints.find(c => c.id === id);
    if (!complaint) return;

    let attachmentsHtml = '<p style="color: #666; font-style: italic; margin-top: 5px;">No documents attached.</p>';
    if (complaint.attachments && complaint.attachments.length > 0) {
        attachmentsHtml = complaint.attachments.map(att => `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 5px 10px; background: #fff; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
                <span style="font-size: 0.9em;">📄 ${att.originalName}</span>
                <button class="btn-mini" onclick="downloadFile('${att.id}', '${att.originalName}')" title="Download Document">⬇️ Download</button>
            </div>
        `).join('');
    }

    const modalBody = document.getElementById('finalDecisionModalBody');
    modalBody.innerHTML = `
        <div class="review-section">
            <h3>Complaint Summary</h3>
            <div class="detail-grid">
                <div>
                    <p><strong>Reference:</strong> #CMP-${complaint.id.substring(0,6).toUpperCase()}</p>
                    <p><strong>Student:</strong> ${complaint.student?.user?.name || 'Unknown'}</p>
                    <p><strong>Department:</strong> ${complaint.student?.department || 'N/A'}</p>
                </div>
                <div>
                    <p><strong>Category:</strong> ${complaint.category}</p>
                    <p><strong>Priority:</strong> ${complaint.priority}</p>
                    <p><strong>Date:</strong> ${new Date(complaint.createdAt).toLocaleDateString()}</p>
                </div>
            </div>
            <div style="margin-top: 1rem;">
                <p><strong>Title:</strong> ${complaint.title}</p>
                <p style="margin-top: 5px; color: #555;"><strong>Description:</strong> ${complaint.description}</p>
            </div>
            <div style="margin-top: 1rem;">
                <strong>Attached Documents:</strong>
                ${attachmentsHtml}
            </div>
            <div style="margin-top: 1rem; padding: 1rem; background: #fff3e0; border-left: 4px solid #ff9800;">
                <p><strong>Status:</strong> ESCALATED TO DIRECTOR</p>
                <p style="margin-top: 5px; font-size: 0.9em;">This complaint has been forwarded by DSW staff for a final director decision.</p>
            </div>
        </div>
        <div class="review-section">
            <h3>Director's Final Decision</h3>
            <div class="decision-options" style="display: flex; gap: 15px; margin-bottom: 15px;">
                <label class="option-box" style="flex: 1; padding: 10px; border: 1px solid #ccc; border-radius: 4px; cursor: pointer;">
                    <input type="radio" name="director-decision" value="RESOLVED" checked>
                    <span>✓ Resolve Complaint</span>
                </label>
                <label class="option-box" style="flex: 1; padding: 10px; border: 1px solid #ccc; border-radius: 4px; cursor: pointer;">
                    <input type="radio" name="director-decision" value="REJECTED">
                    <span>✕ Reject Complaint</span>
                </label>
            </div>
            <textarea id="complaintResolutionText" class="form-textarea" placeholder="Official resolution remarks from Director (required)" rows="3" required></textarea>
        </div>
        <div class="modal-actions">
            <button class="btn-cancel" onclick="closeFinalDecisionModal()">Cancel</button>
            <button class="btn-submit-modal" onclick="submitComplaintDecision('${complaint.id}')">Issue Decision</button>
        </div>
    `;

    document.getElementById('finalDecisionModal').style.display = 'flex';
}

function closeFinalDecisionModal() {
    document.getElementById('finalDecisionModal').style.display = 'none';
}

async function submitComplaintDecision(id) {
    const resolution = document.getElementById('complaintResolutionText').value;
    if (!resolution || resolution.length < 10) {
        alert('❌ Please provide at least 10 characters for the resolution remarks.');
        return;
    }

    const radios = document.getElementsByName('director-decision');
    let status = 'RESOLVED';
    for (const radio of radios) {
        if (radio.checked) {
            status = radio.value;
            break;
        }
    }

    try {
        await resolveComplaint(id, status, resolution);
        alert('✅ Final decision issued successfully!');
        closeFinalDecisionModal();
        await loadDashboardData();
    } catch (e) {
        alert('❌ Error: ' + e.message);
    }
}

async function openCertificateVerificationModal(id) {
    const cert = pendingCertificates.find(c => c.id === id);
    if (!cert) return;

    let attachmentsHtml = '<p style="color: #666; font-style: italic; margin-top: 5px;">No documents attached.</p>';
    if (cert.attachments && cert.attachments.length > 0) {
        attachmentsHtml = cert.attachments.map(att => `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 5px 10px; background: #fff; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
                <span style="font-size: 0.9em;">📄 ${att.originalName}</span>
                <button class="btn-mini" onclick="downloadFile('${att.id}', '${att.originalName}')" title="Download Document">⬇️ Download</button>
            </div>
        `).join('');
    }

    const modalBody = document.getElementById('certificateModalBody');
    modalBody.innerHTML = `
        <div class="review-section">
            <h3>Certificate Details</h3>
            <div class="detail-grid">
                <div>
                    <p><strong>Reference:</strong> #CERT-${cert.id.substring(0,6).toUpperCase()}</p>
                    <p><strong>Student:</strong> ${cert.student?.user?.name || 'Unknown'}</p>
                    <p><strong>ID:</strong> ${cert.student?.studentId || 'N/A'}</p>
                </div>
                <div>
                    <p><strong>Department:</strong> ${cert.student?.department || 'N/A'}</p>
                    <p><strong>Batch:</strong> ${cert.student?.batch || 'N/A'}</p>
                    <p><strong>Request Date:</strong> ${new Date(cert.createdAt).toLocaleDateString()}</p>
                </div>
            </div>
            <div style="margin-top: 1rem;">
                <p><strong>Purpose:</strong> ${cert.purpose}</p>
                <p style="margin-top: 5px; color: #555;"><strong>Description:</strong> ${cert.description || 'N/A'}</p>
            </div>
            <div style="margin-top: 1rem;">
                <strong>Attached Documents:</strong>
                ${attachmentsHtml}
            </div>
            <div style="margin-top: 1rem; padding: 1rem; background: #e8f5e9; border-left: 4px solid #4CAF50;">
                <p>✓ Documents verified by DSW Staff</p>
                <p>✓ Ready for final Director approval</p>
            </div>
        </div>
        <div class="review-section">
            <h3>Issuance Action</h3>
            <div class="decision-options" style="display: flex; gap: 15px; margin-bottom: 15px;">
                <label class="option-box" style="flex: 1; padding: 10px; border: 1px solid #ccc; border-radius: 4px; cursor: pointer;">
                    <input type="radio" name="cert-decision" value="DIRECTOR_APPROVED" checked>
                    <span>✓ Approve Certificate</span>
                </label>
                <label class="option-box" style="flex: 1; padding: 10px; border: 1px solid #ccc; border-radius: 4px; cursor: pointer;">
                    <input type="radio" name="cert-decision" value="REJECTED">
                    <span>✕ Reject</span>
                </label>
            </div>
            <textarea id="certRejectionReason" class="form-textarea" placeholder="Rejection reason (required only if rejecting)" rows="2"></textarea>
        </div>
        <div class="modal-actions">
            <button class="btn-cancel" onclick="closeCertificateVerificationModal()">Cancel</button>
            <button class="btn-submit-modal" onclick="submitCertDecision('${cert.id}')">Sign & Issue</button>
        </div>
    `;

    document.getElementById('certificateVerificationModal').style.display = 'flex';
}

function closeCertificateVerificationModal() {
    document.getElementById('certificateVerificationModal').style.display = 'none';
}

async function submitCertDecision(id) {
    const radios = document.getElementsByName('cert-decision');
    let status = 'DIRECTOR_APPROVED';
    for (const radio of radios) {
        if (radio.checked) {
            status = radio.value;
            break;
        }
    }

    const rejectionReason = document.getElementById('certRejectionReason').value;
    if (status === 'REJECTED' && !rejectionReason) {
        alert('❌ Please provide a reason for rejecting the certificate.');
        return;
    }

    try {
        await directorApproveCertificate(id, status, rejectionReason);
        alert('✅ Certificate decision recorded successfully!');
        closeCertificateVerificationModal();
        await loadDashboardData();
    } catch (e) {
        alert('❌ Error: ' + e.message);
    }
}

window.onclick = function(event) {
    const certModal = document.getElementById('certificateVerificationModal');
    const decisionModal = document.getElementById('finalDecisionModal');
    if (event.target === certModal) closeCertificateVerificationModal();
    if (event.target === decisionModal) closeFinalDecisionModal();
};

async function handleLogout() {
    try {
        await logout();
        window.location.href = 'admin-login.html';
    } catch (error) {
        clearAuth();
        window.location.href = 'admin-login.html';
    }
}
