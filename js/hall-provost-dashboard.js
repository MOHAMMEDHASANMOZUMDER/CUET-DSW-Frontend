// hall-provost-dashboard.js
// Depends on api.js being loaded before this file

let incomingTransfers = [];
let allTransfers = [];
let myHall = null;
let hallRooms = [];

// Initialize Dashboard
document.addEventListener('DOMContentLoaded', async () => {
    if (!requireAuth(['HALL_PROVOST', 'ADMIN'])) return;

    try {
        await initializeDashboard();
        
        // Setup logout
        const logoutBtn = document.querySelector('.btn-logout');
        if (logoutBtn) {
            logoutBtn.onclick = handleLogout;
        }
    } catch (error) {
        console.error('Failed to load Provost dashboard:', error);
    }
});

async function initializeDashboard() {
    try {
        const user = getCurrentUser();
        
        // Get hall directly from staffProfile which now includes hall info
        if (!user.staffProfile || !user.staffProfile.hallId) {
            console.warn("No hall assigned to this provost");
            document.getElementById('currentHallName').textContent = "Unassigned";
            return;
        }
        
        myHall = {
            id: user.staffProfile.hallId,
            name: user.staffProfile.hall?.name || 'Unknown Hall',
            code: user.staffProfile.hall?.code,
        };

        // Update UI with Hall Name
        document.getElementById('currentHallName').textContent = `${myHall.name} Provost`;
        document.title = `Hall Provost Dashboard - ${myHall.name} | CUET DSW Portal`;
        document.getElementById('pendingTransfersTitle').textContent = `Pending Transfer Applications (to ${myHall.name})`;
        document.getElementById('hallOccupancyName').textContent = myHall.name;
        document.getElementById('decisionLogSubtitle').textContent = `Track approval decisions for ${myHall.name}`;
        document.getElementById('allocatedRoomsHallName').textContent = `${myHall.name} - All Rooms`;

        await Promise.all([
            loadTransfers(),
            loadRooms()
        ]);
    } catch (error) {
        console.error('Initialization error:', error);
    }
}

async function loadTransfers() {
    try {
        const [pendingData, allData] = await Promise.all([
            getProvostIncomingTransfers({ status: 'FORWARDED_TO_PROVOST' }),
            getProvostIncomingTransfers({ status: 'ALL' })
        ]);

        incomingTransfers = pendingData.items || pendingData;
        allTransfers = allData.items || allData;

        populatePendingTransfers();
        renderDecisionLog();
    } catch (error) {
        console.error('Failed to load transfers:', error);
    }
}

async function loadRooms() {
    try {
        if (!myHall) return;
        hallRooms = await getRoomsByHall(myHall.id);
        
        let totalRooms = hallRooms.length;
        let totalCapacity = 0;
        let totalOccupied = 0;

        hallRooms.forEach(r => {
            totalCapacity += r.capacity;
            totalOccupied += r._count?.students || 0;
        });
        
        let totalAvailableRooms = hallRooms.filter(r => (r._count?.students || 0) < r.capacity).length;
        let totalAllocatedRooms = totalRooms - totalAvailableRooms;

        // Update stats
        document.getElementById('totalRooms').textContent = totalRooms;
        document.getElementById('totalAllocated').textContent = totalAllocatedRooms;
        document.getElementById('totalAvailable').textContent = totalAvailableRooms;

        const percentage = totalCapacity > 0 ? Math.round((totalOccupied / totalCapacity) * 100) : 0;
        document.getElementById('hallOccupancyStatus').textContent = `${percentage}% (${totalOccupied}/${totalCapacity} seats)`;
        
        const progressBar = document.querySelector('.progress');
        if (progressBar) {
            progressBar.style.width = percentage + '%';
        }
    } catch (error) {
        console.error('Failed to load rooms:', error);
    }
}

function populatePendingTransfers() {
    const queue = document.getElementById('pendingTransfersQueue');
    if (!queue) return;

    if (incomingTransfers.length === 0) {
        queue.innerHTML = '<p style="padding: 1.5rem; text-align: center; color: #999;">No pending transfer applications</p>';
        return;
    }

    queue.innerHTML = incomingTransfers.map((t, idx) => `
        <div class="queue-item" onclick="openTransferApprovalModal(${idx})">
            <div class="queue-item-header">
                <span class="queue-ref">#HALL-${t.id.substring(0,6).toUpperCase()}</span>
                <span class="queue-badge" style="background-color: #ff9800; color: white;">Pending Review</span>
            </div>
            <p class="queue-student">Student: ${t.student?.user?.name || t.studentId.substring(0,8)}</p>
            <p class="queue-title">Transfer Request</p>
            <p class="queue-info">From: ${t.fromHall?.name || 'Unknown'}</p>
            <span class="queue-time">${new Date(t.updatedAt).toLocaleDateString()}</span>
        </div>
    `).join('');
}

function renderDecisionLog() {
    const tbody = document.getElementById('decisionLogTableBody');
    if (!tbody) return;

    const completed = allTransfers.filter(t => t.status !== 'FORWARDED_TO_PROVOST' && t.status !== 'SUBMITTED' && t.status !== 'DSW_REVIEWING' && t.status !== 'DOCUMENTS_VERIFIED');
    
    if (completed.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 20px; color: #666;">No official decisions logged yet.</td></tr>';
        return;
    }

    tbody.innerHTML = completed.map(t => {
        let decisionHtml = '';
        if (['PROVOST_APPROVED', 'ROOM_ALLOCATED'].includes(t.status)) {
            decisionHtml = '<td class="decision approved">Approved</td>';
        } else if (t.status === 'REJECTED') {
            decisionHtml = '<td class="decision rejected">Rejected</td>';
        } else {
            decisionHtml = `<td>${t.status}</td>`;
        }

        let roomText = 'N/A';
        if (t.status === 'ROOM_ALLOCATED') {
            roomText = 'Allocated ✓';
        }

        return `
            <tr>
                <td>#HALL-${t.id.substring(0,6).toUpperCase()}</td>
                <td>${t.student?.user?.name || 'Unknown'}</td>
                <td>${t.fromHall?.name || 'Unknown'} → ${t.toHall?.name || 'Unknown'}</td>
                ${decisionHtml}
                <td>${roomText}</td>
                <td>${new Date(t.updatedAt).toLocaleDateString()}</td>
            </tr>
        `;
    }).join('');
}

function openTransferApprovalModal(idx) {
    const transfer = incomingTransfers[idx];
    if (!transfer) return;
    
    window.currentTransferIndex = idx;
    
    const details = document.getElementById('transferModalDetails');
    details.innerHTML = `
        <div>
            <p><strong>Reference:</strong> #HALL-${transfer.id.substring(0,6).toUpperCase()}</p>
            <p><strong>Student:</strong> ${transfer.student?.user?.name || 'Unknown'}</p>
            <p><strong>ID:</strong> ${transfer.student?.studentId || 'N/A'}</p>
        </div>
        <div>
            <p><strong>Current Hall:</strong> ${transfer.fromHall?.name || 'Unknown'}</p>
            <p><strong>Requested Hall:</strong> ${transfer.toHall?.name || 'Unknown'}</p>
            <p><strong>Reason:</strong> ${transfer.reason}</p>
        </div>
    `;

    // Render attachments
    const attachmentsContainer = document.getElementById('transferModalAttachments');
    if (transfer.attachments && transfer.attachments.length > 0) {
        attachmentsContainer.innerHTML = transfer.attachments.map(att => `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 5px 10px; background: #fff; border: 1px solid #ddd; border-radius: 4px; margin-top: 5px;">
                <span style="font-size: 0.9em;">📄 ${att.originalName}</span>
                <button class="btn-mini" onclick="downloadFile('${att.id}', '${att.originalName}')" title="Download Document">⬇️ Download</button>
            </div>
        `).join('');
    } else {
        attachmentsContainer.innerHTML = '<p style="color: #666; font-style: italic; margin-top: 5px;">No documents attached.</p>';
    }
    
    document.getElementById('transferApprovalModal').style.display = 'flex';
}

function closeTransferApprovalModal() {
    document.getElementById('transferApprovalModal').style.display = 'none';
}

async function submitTransferDecision(event) {
    event.preventDefault();
    
    const idx = window.currentTransferIndex;
    const transfer = incomingTransfers[idx];
    if (!transfer) return;

    const radios = document.getElementsByName('decision');
    let decision = 'approve';
    for (const radio of radios) {
        if (radio.checked) {
            decision = radio.value;
            break;
        }
    }

    if (decision === 'reject') {
        const reason = document.getElementById('transferRejectionReason').value;
        if (!reason || reason.length < 5) {
            alert('❌ Please provide a rejection reason.');
            return;
        }
        
        try {
            await rejectTransfer(transfer.id, reason);
            alert('✅ Application Rejected.');
            closeTransferApprovalModal();
            await loadTransfers();
        } catch (e) {
            alert('❌ Error: ' + e.message);
        }
    } else {
        // Approve
        try {
            await provostApproveTransfer(transfer.id);
            alert('✅ Application Approved. Proceeding to allocation.');
            closeTransferApprovalModal();
            openUpdateOccupancyModal(idx);
        } catch (e) {
            alert('❌ Error: ' + e.message);
        }
    }
}

function openUpdateOccupancyModal(idx) {
    const transfer = incomingTransfers[idx];
    if (!transfer) {
        alert("Transfer application not found.");
        return;
    }
    
    window.currentTransferIndex = idx;
    
    document.getElementById('allocationStudentName').textContent = transfer.student?.user?.name || 'Unknown';
    document.getElementById('allocationStudentId').textContent = transfer.student?.studentId || 'N/A';
    document.getElementById('allocationStudentDept').textContent = transfer.student?.department || 'N/A';
    document.getElementById('allocationFromHall').textContent = transfer.fromHall?.name || 'Unknown';
    document.getElementById('allocationToHall').textContent = transfer.toHall?.name || 'Unknown';
    
    // Populate available rooms
    const availableRooms = hallRooms.filter(r => (r._count?.students || 0) < r.capacity);
    const container = document.getElementById('roomSelectionContainer');
    
    if (availableRooms.length === 0) {
        container.innerHTML = '<p style="padding: 1rem; text-align: center; color: #d32f2f;">No available rooms in this hall. Please update room capacities or free up rooms before allocating.</p>';
    } else {
        container.innerHTML = availableRooms.map(r => `
            <label class="room-option" style="display: block; margin-bottom: 10px; padding: 10px; border: 1px solid #ccc; border-radius: 4px; cursor: pointer;">
                <input type="radio" name="roomSelection" value="${r.id}">
                <div class="room-option-content" style="display: inline-block; margin-left: 10px; vertical-align: top;">
                    <strong>Room ${r.roomNumber}</strong>
                    <p style="margin: 0; font-size: 0.9em; color: #555;">Capacity: ${r._count?.students || 0}/${r.capacity} seats taken | Floor: ${r.floor}</p>
                </div>
            </label>
        `).join('');
    }
    
    document.getElementById('updateOccupancyModal').style.display = 'flex';
}

function closeUpdateOccupancyModal() {
    document.getElementById('updateOccupancyModal').style.display = 'none';
    loadTransfers(); // Refresh since we may have just approved but aborted allocation
}

async function confirmRoomAllocation() {
    const transfer = incomingTransfers[window.currentTransferIndex];
    const selectedRoom = document.querySelector('input[name="roomSelection"]:checked');
    const note = document.getElementById('roomAllocationNote').value;
    
    if (!selectedRoom || !transfer) {
        alert('❌ Please select a room from the list.');
        return;
    }
    
    try {
        await allocateRoom(transfer.id, selectedRoom.value, note);
        alert('✅ Room allocated successfully!');
        closeUpdateOccupancyModal();
        await Promise.all([loadTransfers(), loadRooms()]);
    } catch (e) {
        alert('❌ Error: ' + e.message);
    }
}

function openAllocatedRoomsModal() {
    const container = document.getElementById('roomsContainer');
    if (!container) return;

    if (hallRooms.length === 0) {
        container.innerHTML = '<p style="padding: 1rem; text-align: center;">No rooms exist in this hall.</p>';
        document.getElementById('allocatedRoomsModal').style.display = 'flex';
        return;
    }

    container.innerHTML = hallRooms.map(r => {
        const occ = r._count?.students || 0;
        const isFull = occ >= r.capacity;
        
        let availabilityHtml = isFull 
            ? '<span style="color: #D84315; font-weight: bold;">FULL</span>' 
            : '<span style="color: #4CAF50; font-weight: bold;">AVAILABLE</span>';

        return `
            <div class="room-card" style="border: 1px solid #eee; margin-bottom: 15px; padding: 15px; border-radius: 8px;">
                <div class="room-header" style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #eee; padding-bottom: 10px; margin-bottom: 10px;">
                    <h4 style="margin: 0;">Room ${r.roomNumber} (Floor ${r.floor})</h4>
                    <span class="room-capacity" style="background: #f5f5f5; padding: 4px 8px; border-radius: 4px; font-size: 0.85em;">${occ}/${r.capacity} Students</span>
                </div>
                <div class="room-details" style="margin-bottom: 10px; font-size: 0.9em;">
                    <p style="margin: 5px 0;"><strong>Total Seat Capacity:</strong> ${r.capacity}</p>
                    <p style="margin: 5px 0;"><strong>Current Occupancy:</strong> ${occ}</p>
                    <p style="margin: 5px 0;"><strong>Availability:</strong> ${availabilityHtml}</p>
                </div>
            </div>
        `;
    }).join('');

    document.getElementById('allocatedRoomsModal').style.display = 'flex';
}

function closeAllocatedRoomsModal() {
    document.getElementById('allocatedRoomsModal').style.display = 'none';
}

window.onclick = function(event) {
    const transferModal = document.getElementById('transferApprovalModal');
    const allocatedModal = document.getElementById('allocatedRoomsModal');
    const occupancyModal = document.getElementById('updateOccupancyModal');
    if (event.target === transferModal) closeTransferApprovalModal();
    if (event.target === allocatedModal) closeAllocatedRoomsModal();
    if (event.target === occupancyModal) closeUpdateOccupancyModal();
};

async function handleLogout() {
    try {
        await logout();
        window.location.href = 'provost-login.html';
    } catch (error) {
        clearAuth();
        window.location.href = 'provost-login.html';
    }
}
