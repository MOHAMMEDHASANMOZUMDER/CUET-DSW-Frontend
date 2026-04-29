// dsw-staff-dashboard.js - DSW Staff Dashboard Logic
// Depends on api.js being loaded before this file

let currentComplaints = [];
let currentTransfers = [];
let currentCertificates = [];
let selectedApplicationId = null;

// Initialize Dashboard
document.addEventListener('DOMContentLoaded', async () => {
    if (!requireAuth(['DSW_STAFF', 'ADMIN'])) return;

    try {
        await loadDashboardData();
        
        // Setup logout
        const logoutBtn = document.querySelector('.btn-logout');
        if (logoutBtn) {
            logoutBtn.onclick = handleLogout;
        }
    } catch (error) {
        console.error('Failed to load DSW dashboard:', error);
    }
});

async function loadDashboardData() {
    try {
        const [complaints, transfers, certs] = await Promise.all([
            getAllComplaints(),
            getAllTransferApplications(),
            getAllCertificateRequests()
        ]);
        
        currentComplaints = complaints.items || complaints;
        currentTransfers = transfers.items || transfers;
        currentCertificates = certs.items || certs;
        
        renderComplaintsQueue();
        renderTransfersQueue();
        renderRecentUpdates();
        renderDocumentsTable();
        updateStats();
    } catch (error) {
        console.error('Error loading data:', error);
    }
}

function updateStats() {
    const pendingComplaints = currentComplaints.filter(c => c.status === 'SUBMITTED' || c.status === 'UNDER_REVIEW').length;
    const pendingTransfers = currentTransfers.filter(t => t.status === 'SUBMITTED' || t.status === 'DSW_REVIEWING').length;
    
    // In actual HTML there are stat cards, update them if they exist
    const statCards = document.querySelectorAll('.stat-number');
    if (statCards.length >= 2) {
        statCards[0].textContent = pendingComplaints;
        statCards[1].textContent = pendingTransfers;
    }
}

// Modal Management
function openComplaintReviewModal() {
    renderComplaintsModalList();
    document.getElementById('complaintReviewModal').style.display = 'flex';
}

function closeComplaintReviewModal() {
    document.getElementById('complaintReviewModal').style.display = 'none';
}

function openTransferReviewModal() {
    renderTransfersModalList();
    document.getElementById('transferReviewModal').style.display = 'flex';
}

function closeTransferReviewModal() {
    document.getElementById('transferReviewModal').style.display = 'none';
}

function openDocumentModal(id) {
    const cert = currentCertificates.find(c => c.id === id);
    if (!cert) return;

    let attachmentsHtml = '<p style="color: #666; font-style: italic;">No documents attached.</p>';
    if (cert.attachments && cert.attachments.length > 0) {
        attachmentsHtml = cert.attachments.map(att => `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px; border: 1px solid #eee; border-radius: 4px; margin-top: 5px;">
                <span style="display: flex; align-items: center; gap: 8px;">
                    📄 ${att.originalName} 
                    <span style="font-size: 0.8em; color: #888;">(${(att.size / 1024).toFixed(1)} KB)</span>
                </span>
                <button class="btn-mini" onclick="downloadFile('${att.id}', '${att.originalName}')" title="Download Document">⬇️ Download</button>
            </div>
        `).join('');
    }

    const modalBody = document.getElementById('documentModalBody');
    modalBody.innerHTML = `
        <div class="review-section">
            <h3>Certificate Request Details</h3>
            <p><strong>Student:</strong> ${cert.student.user.name}</p>
            <p><strong>Purpose:</strong> ${cert.purpose}</p>
            <p><strong>Description:</strong> ${cert.description || 'N/A'}</p>
            
            <div style="margin-top: 20px;">
                <h4>Attached Documents</h4>
                ${attachmentsHtml}
            </div>

            <div class="attachment-preview" style="margin-top: 20px;">
                <p><strong>Status:</strong> <span class="status-badge ${cert.status.toLowerCase()}">${cert.status}</span></p>
                <p><strong>Submitted:</strong> ${new Date(cert.createdAt).toLocaleDateString()}</p>
            </div>
        </div>
        <div class="modal-actions">
            <button class="btn-cancel" onclick="closeDocumentModal()">Close</button>
            ${(cert.status === 'SUBMITTED' || cert.status === 'PENDING') ? `<button class="btn-submit-modal" onclick="approveDocuments('${cert.id}')">Verify Documents</button>` : ''}
        </div>
    `;

    document.getElementById('documentModal').style.display = 'flex';
}

function closeDocumentModal() {
    document.getElementById('documentModal').style.display = 'none';
}

// Rendering Lists
function renderComplaintsQueue() {
    // The first complaint-queue class belongs to complaints
    const queues = document.querySelectorAll('.complaint-queue');
    if (queues.length < 1) return;
    const queue = queues[0];
    
    const pending = currentComplaints.filter(c => c.status === 'SUBMITTED' || c.status === 'UNDER_REVIEW');
    
    if (pending.length === 0) {
        queue.innerHTML = '<p class="empty-msg" style="padding: 1.5rem; text-align: center; color: #999;">No pending complaints to review</p>';
        return;
    }
    
    queue.innerHTML = pending.slice(0, 5).map(c => `
        <div class="queue-item" onclick="openComplaintReviewModal()">
            <div class="queue-item-header">
                <span class="queue-ref">ID: ${c.id.substring(0,8)}</span>
                <span class="queue-badge">${c.priority}</span>
            </div>
            <p class="queue-student">Student: ${c.student.user.name}</p>
            <p class="queue-title">${c.title}</p>
            <span class="queue-time">${c.category}</span>
        </div>
    `).join('');
}

function renderTransfersQueue() {
    // The second complaint-queue class belongs to transfers
    const queues = document.querySelectorAll('.complaint-queue');
    if (queues.length < 2) return;
    const queue = queues[1];
    
    const pending = currentTransfers.filter(t => t.status === 'SUBMITTED' || t.status === 'DSW_REVIEWING');
    
    if (pending.length === 0) {
        queue.innerHTML = '<p class="empty-msg" style="padding: 1.5rem; text-align: center; color: #999;">No pending transfers to review</p>';
        return;
    }
    
    queue.innerHTML = pending.slice(0, 5).map(t => `
        <div class="queue-item" onclick="openTransferReviewModal()">
            <div class="queue-item-header">
                <span class="queue-ref">ID: ${t.id.substring(0,8)}</span>
                <span class="queue-badge">${t.status}</span>
            </div>
            <p class="queue-student">Student: ${t.studentId.substring(0,8)}</p>
            <p class="queue-title">Transfer to Hall ${t.toHallId}</p>
            <span class="queue-time">Review Docs</span>
        </div>
    `).join('');
}

function renderRecentUpdates() {
    const list = document.getElementById('updatesList');
    if (!list) return;

    // Sort complaints by updatedAt descending, then take top 3-4
    const recent = [...currentComplaints].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 4);

    if (recent.length === 0) {
        list.innerHTML = '<p style="padding: 1rem; color: #666; text-align: center;">No recent updates</p>';
        return;
    }

    list.innerHTML = recent.map(c => {
        let statusClass = 'pending';
        if (c.status === 'RESOLVED' || c.status === 'CLOSED') statusClass = 'resolved';
        else if (c.status === 'UNDER_REVIEW') statusClass = 'in-progress';
        
        // simple relative time formatting
        const diffMs = new Date() - new Date(c.updatedAt);
        const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
        let timeStr = 'Updated just now';
        if (diffHrs > 24) timeStr = `Updated ${Math.floor(diffHrs/24)} days ago`;
        else if (diffHrs > 0) timeStr = `Updated ${diffHrs} hours ago`;

        return `
            <div class="update-item" onclick="openComplaintUpdateModal()" style="cursor:pointer">
                <span class="update-status ${statusClass}">${c.status.replace(/_/g, ' ')}</span>
                <div>
                    <p>ID: ${c.id.substring(0,8)}</p>
                    <span>${timeStr}</span>
                </div>
            </div>
        `;
    }).join('');
}

function renderDocumentsTable() {
    const tbody = document.getElementById('documentsTableBody');
    if (!tbody) return;

    const pendingCerts = currentCertificates.filter(c => c.status === 'SUBMITTED' || c.status === 'PENDING');

    if (pendingCerts.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding: 20px; color: #666;">No pending documents to review</td></tr>';
        return;
    }

    tbody.innerHTML = pendingCerts.map(c => `
        <tr>
            <td>#CERT-${c.id.substring(0,6).toUpperCase()}</td>
            <td>${c.student.user.name}</td>
            <td>${c.purpose}</td>
            <td><button class="btn-mini" onclick="openDocumentModal('${c.id}')">View</button></td>
            <td><span class="status-badge pending">Pending</span></td>
            <td><button class="btn-mini approve" onclick="approveDocuments('${c.id}')" title="Verify Documents">✓</button></td>
        </tr>
    `).join('');
}

function renderComplaintsModalList() {
    const container = document.querySelector('#complaintReviewModal .modal-body') || document.querySelector('#complaintReviewModal .modal-form');
    if (!container) return;
    
    const pending = currentComplaints.filter(c => c.status === 'SUBMITTED' || c.status === 'UNDER_REVIEW');
    
    container.innerHTML = `
        <h3>Pending Complaints (${pending.length})</h3>
        <div class="list-container" style="max-height: 400px; overflow-y: auto;">
            ${pending.length === 0 ? '<p>No pending complaints.</p>' : pending.map(c => `
                <div class="review-card" style="border:1px solid #eee; margin:10px 0; padding:15px; border-radius: 8px;">
                    <h4 style="margin: 0 0 10px 0">${c.title} <span class="queue-badge" style="font-size: 0.8em; padding: 2px 6px;">${c.priority}</span></h4>
                    <p style="margin: 0 0 10px 0; color: #555;">${c.description}</p>
                    
                    ${c.attachments && c.attachments.length > 0 ? `
                        <div style="margin-bottom: 15px;">
                            <h5 style="margin: 0 0 5px 0;">Attached Documents:</h5>
                            ${c.attachments.map(att => `
                                <div style="display: flex; justify-content: space-between; align-items: center; padding: 5px 10px; background: #f9f9f9; border: 1px solid #eee; border-radius: 4px; margin-top: 5px;">
                                    <span style="font-size: 0.9em;">📄 ${att.originalName}</span>
                                    <button class="btn-mini" onclick="downloadFile('${att.id}', '${att.originalName}')" title="Download Document">⬇️ Download</button>
                                </div>
                            `).join('')}
                        </div>
                    ` : '<p style="color: #666; font-style: italic; font-size: 0.9em; margin-bottom: 15px;">No documents attached.</p>'}
                    
                    <div style="display: flex; gap: 10px;">
                        <button class="btn-action" style="padding: 5px 10px; font-size: 0.9em;" onclick="updateComplaintStatusUI('${c.id}', 'FORWARDED')">Forward</button>
                        <button class="btn-cancel" style="padding: 5px 10px; font-size: 0.9em;" onclick="updateComplaintStatusUI('${c.id}', 'REJECTED')">Reject</button>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

function renderTransfersModalList() {
    const container = document.querySelector('#transferReviewModal .modal-body') || document.querySelector('#transferReviewModal .modal-form');
    if (!container) return;
    
    const pending = currentTransfers.filter(t => t.status === 'SUBMITTED' || t.status === 'DSW_REVIEWING');
    
    container.innerHTML = `
        <h3>Pending Transfers (${pending.length})</h3>
        <div class="list-container" style="max-height: 400px; overflow-y: auto;">
            ${pending.length === 0 ? '<p>No pending transfers.</p>' : pending.map(t => `
                <div class="review-card" style="border:1px solid #eee; margin:10px 0; padding:15px; border-radius: 8px;">
                    <h4 style="margin: 0 0 10px 0">Transfer to Hall ${t.toHallId.substring(0,8)}...</h4>
                    <p style="margin: 0 0 10px 0; color: #555;">Reason: ${t.reason}</p>
                    
                    ${t.attachments && t.attachments.length > 0 ? `
                        <div style="margin-bottom: 15px;">
                            <h5 style="margin: 0 0 5px 0;">Attached Documents:</h5>
                            ${t.attachments.map(att => `
                                <div style="display: flex; justify-content: space-between; align-items: center; padding: 5px 10px; background: #f9f9f9; border: 1px solid #eee; border-radius: 4px; margin-top: 5px;">
                                    <span style="font-size: 0.9em;">📄 ${att.originalName}</span>
                                    <button class="btn-mini" onclick="downloadFile('${att.id}', '${att.originalName}')" title="Download Document">⬇️ Download</button>
                                </div>
                            `).join('')}
                        </div>
                    ` : '<p style="color: #666; font-style: italic; font-size: 0.9em; margin-bottom: 15px;">No documents attached.</p>'}

                    <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                        <button class="btn-action" style="padding: 5px 10px; font-size: 0.9em;" onclick="verifyDocs('${t.id}')">Verify Documents</button>
                        <button class="btn-action" style="padding: 5px 10px; font-size: 0.9em;" onclick="forwardTransfer('${t.id}')">Forward to Provost</button>
                        <button class="btn-cancel" style="padding: 5px 10px; font-size: 0.9em;" onclick="rejectTransferUI('${t.id}')">Reject</button>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

// Action Handlers
async function handleComplaintAction(id) {
    openComplaintReviewModal();
}

async function handleTransferAction(id) {
    openTransferReviewModal();
}

async function updateComplaintStatusUI(id, status) {
    try {
        const comment = prompt('Add an optional comment:');
        if (comment === null) return; // Cancelled
        await updateComplaintStatus(id, status, comment);
        alert('✅ Complaint status updated!');
        await loadDashboardData();
        renderComplaintsModalList();
    } catch (e) {
        alert('❌ Error: ' + e.message);
    }
}

async function verifyDocs(id) {
    try {
        await verifyDocuments(id);
        alert('✅ Documents verified!');
        await loadDashboardData();
        renderTransfersModalList();
    } catch (e) {
        alert('❌ Error: ' + e.message);
    }
}

async function forwardTransfer(id) {
    try {
        await forwardToProvost(id);
        alert('✅ Forwarded to Provost!');
        await loadDashboardData();
        renderTransfersModalList();
    } catch (e) {
        alert('❌ Error: ' + e.message);
    }
}

async function rejectTransferUI(id) {
    try {
        const reason = prompt('Reason for rejection:');
        if (!reason) return; // Cancelled or empty
        await rejectTransfer(id, reason);
        alert('✅ Transfer rejected.');
        await loadDashboardData();
        renderTransfersModalList();
    } catch (e) {
        alert('❌ Error: ' + e.message);
    }
}

async function approveDocuments(id) {
    try {
        if (!confirm('Are you sure you want to verify the documents for this certificate request?')) return;
        
        await verifyCertificateDocuments(id, 'DOCUMENTS_VERIFIED');
        alert('✅ Documents verified successfully!');
        closeDocumentModal();
        await loadDashboardData();
    } catch (e) {
        alert('❌ Error: ' + e.message);
    }
}

// Close modals on background click
window.onclick = function(event) {
    const complaintModal = document.getElementById('complaintReviewModal');
    const transferModal = document.getElementById('transferReviewModal');
    const documentModal = document.getElementById('documentModal');
    if (event.target === complaintModal) closeComplaintReviewModal();
    if (event.target === transferModal) closeTransferReviewModal();
    if (event.target === documentModal) closeDocumentModal();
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

// Fallbacks for static HTML buttons
function openComplaintUpdateModal() {
    openComplaintReviewModal();
}

function openForwardTransferModal() {
    openTransferReviewModal();
}
