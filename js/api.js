// API Configuration
const API_BASE_URL = 'http://localhost:5000/api';

// Storage keys
const TOKEN_KEY = 'dsw_token';
const USER_KEY = 'dsw_user';

/**
 * Generic API request handler
 */
async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    body = null,
    headers = {},
    requiresAuth = true,
  } = options;

  const token = getToken();
  if (requiresAuth && !token) {
    throw new Error('No token found. Please login first.');
  }

  const defaultHeaders = {
    'Content-Type': 'application/json',
    ...headers,
  };

  if (token) {
    defaultHeaders.Authorization = `Bearer ${token}`;
  }

  const config = {
    method,
    headers: defaultHeaders,
  };

  if (body && method !== 'GET') {
    config.body = typeof body === 'string' ? body : JSON.stringify(body);
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, config);
    const data = await response.json();

    if (!response.ok) {
      const error = new Error(data.message || 'API request failed');
      error.status = response.status;
      error.data = data;
      throw error;
    }

    return data;
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
}

/**
 * Authentication functions
 */
function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

function removeToken() {
  localStorage.removeItem(TOKEN_KEY);
}

function getCurrentUser() {
  const user = localStorage.getItem(USER_KEY);
  return user ? JSON.parse(user) : null;
}

function setCurrentUser(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

function clearAuth() {
  removeToken();
  localStorage.removeItem(USER_KEY);
}

/**
 * Auth API calls
 */
async function login(email, password) {
  const response = await apiRequest('/auth/login', {
    method: 'POST',
    body: { email, password },
    requiresAuth: false,
  });

  setToken(response.data.token);
  setCurrentUser(response.data.user);

  return response.data;
}

async function logout() {
  try {
    await apiRequest('/auth/logout', { method: 'POST' });
  } finally {
    clearAuth();
  }
}

async function getMe() {
  const response = await apiRequest('/auth/me');
  return response.data;
}

async function changePassword(oldPassword, newPassword, confirmPassword) {
  const response = await apiRequest('/auth/change-password', {
    method: 'PATCH',
    body: { oldPassword, newPassword, confirmPassword },
  });
  return response.data;
}

/**
 * Role-based access control
 */
function requireAuth(allowedRoles = []) {
  const user = getCurrentUser();
  if (!user) {
    window.location.href = '/login.html';
    return false;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    alert('You do not have permission to access this page.');
    window.location.href = '/index.html';
    return false;
  }

  return true;
}

/**
 * Student API calls
 */
async function getStudentProfile() {
  const response = await apiRequest('/students/me');
  return response.data;
}

async function updateStudentProfile(data) {
  const response = await apiRequest('/students/me', {
    method: 'PUT',
    body: data,
  });
  return response.data;
}

/**
 * Complaint API calls
 */
async function createComplaint(data) {
  const response = await apiRequest('/complaints', {
    method: 'POST',
    body: data,
  });
  return response.data;
}

async function getMyComplaints(query = {}) {
  const params = new URLSearchParams(query);
  const response = await apiRequest(`/complaints/my?${params}`);
  return response.data;
}

async function getAllComplaints(query = {}) {
  const params = new URLSearchParams(query);
  const response = await apiRequest(`/complaints?${params}`);
  return response.data;
}

async function getComplaintById(id) {
  const response = await apiRequest(`/complaints/${id}`);
  return response.data;
}

async function updateComplaintStatus(id, status, comment = '') {
  const response = await apiRequest(`/complaints/${id}/status`, {
    method: 'PATCH',
    body: { status, comment },
  });
  return response.data;
}

async function assignComplaint(id, assignedToId) {
  const response = await apiRequest(`/complaints/${id}/assign`, {
    method: 'PATCH',
    body: { assignedToId },
  });
  return response.data;
}

async function resolveComplaint(id, status, resolution) {
  const response = await apiRequest(`/complaints/${id}/resolve`, {
    method: 'PATCH',
    body: { status, resolution },
  });
  return response.data;
}

async function getComplaintUpdates(id) {
  const response = await apiRequest(`/complaints/${id}/updates`);
  return response.data;
}

/**
 * Hall Transfer API calls
 */
async function createHallTransferApplication(toHallId, reason) {
  const response = await apiRequest('/hall-transfers', {
    method: 'POST',
    body: { toHallId, reason },
  });
  return response.data;
}

async function getMyTransferApplications(query = {}) {
  const params = new URLSearchParams(query);
  const response = await apiRequest(`/hall-transfers/my?${params}`);
  return response.data;
}

async function getAllTransferApplications(query = {}) {
  const params = new URLSearchParams(query);
  const response = await apiRequest(`/hall-transfers?${params}`);
  return response.data;
}

async function getProvostIncomingTransfers(query = {}) {
  const params = new URLSearchParams(query);
  const response = await apiRequest(`/hall-transfers/provost/incoming?${params}`);
  return response.data;
}

async function dswReviewTransfer(id, status, rejectionReason = '') {
  const response = await apiRequest(`/hall-transfers/${id}/dsw-review`, {
    method: 'PATCH',
    body: { status, rejectionReason },
  });
  return response.data;
}

async function verifyDocuments(id) {
  const response = await apiRequest(`/hall-transfers/${id}/verify-documents`, {
    method: 'PATCH',
  });
  return response.data;
}

async function forwardToProvost(id) {
  const response = await apiRequest(`/hall-transfers/${id}/forward-to-provost`, {
    method: 'PATCH',
  });
  return response.data;
}

async function provostApproveTransfer(id) {
  const response = await apiRequest(`/hall-transfers/${id}/provost-approve`, {
    method: 'PATCH',
  });
  return response.data;
}

async function rejectTransfer(id, rejectionReason = '') {
  const response = await apiRequest(`/hall-transfers/${id}/reject`, {
    method: 'PATCH',
    body: { rejectionReason },
  });
  return response.data;
}

async function allocateRoom(id, roomId, note = '') {
  const response = await apiRequest(`/hall-transfers/${id}/allocate-room`, {
    method: 'POST',
    body: { roomId, note },
  });
  return response.data;
}

/**
 * Certificate API calls
 */
async function createCertificateRequest(purpose, description = '') {
  const response = await apiRequest('/certificates', {
    method: 'POST',
    body: { purpose, description },
  });
  return response.data;
}

async function getMyCertificateRequests(query = {}) {
  const params = new URLSearchParams(query);
  const response = await apiRequest(`/certificates/my?${params}`);
  return response.data;
}

async function getAllCertificateRequests(query = {}) {
  const params = new URLSearchParams(query);
  const response = await apiRequest(`/certificates?${params}`);
  return response.data;
}

async function getCertificateRequestById(id) {
  const response = await apiRequest(`/certificates/${id}`);
  return response.data;
}

async function verifyCertificateDocuments(id, status, rejectionReason = '') {
  const response = await apiRequest(`/certificates/${id}/verify-documents`, {
    method: 'PATCH',
    body: { status, rejectionReason },
  });
  return response.data;
}

async function directorApproveCertificate(id, status, rejectionReason = '') {
  const response = await apiRequest(`/certificates/${id}/director-approve`, {
    method: 'PATCH',
    body: { status, rejectionReason },
  });
  return response.data;
}

async function markCertificateReady(id) {
  const response = await apiRequest(`/certificates/${id}/mark-ready`, {
    method: 'PATCH',
  });
  return response.data;
}

async function markCertificateIssued(id) {
  const response = await apiRequest(`/certificates/${id}/mark-issued`, {
    method: 'PATCH',
  });
  return response.data;
}

/**
 * Hall API calls
 */
async function getAllHalls() {
  const response = await apiRequest('/halls');
  return response.data;
}

async function getHallById(id) {
  const response = await apiRequest(`/halls/${id}`);
  return response.data;
}

/**
 * Room API calls
 */
async function getRoomsByHall(hallId) {
  const response = await apiRequest(`/halls/${hallId}/rooms`);
  return response.data;
}

async function getAvailableRooms(hallId) {
  const response = await apiRequest(`/halls/${hallId}/rooms/available`);
  return response.data;
}

/**
 * File API calls
 */
async function uploadFile(formData) {
  const response = await fetch(`${API_BASE_URL}/files/upload`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${getToken()}`,
    },
    body: formData,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Upload failed');
  }

  return data.data;
}

async function downloadFile(id, filename) {
  const token = getToken();
  const response = await fetch(`${API_BASE_URL}/files/${id}/download`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error('Download failed');
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
}

/**
 * Notification API calls
 */
async function getMyNotifications() {
  const response = await apiRequest('/notifications/my');
  return response.data;
}

async function markNotificationRead(id) {
  const response = await apiRequest(`/notifications/${id}/read`, {
    method: 'PATCH',
  });
  return response.data;
}

async function markAllNotificationsRead() {
  const response = await apiRequest('/notifications/read-all', {
    method: 'PATCH',
  });
  return response.data;
}

// Export functions
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    apiRequest,
    getToken,
    setToken,
    removeToken,
    getCurrentUser,
    setCurrentUser,
    clearAuth,
    login,
    logout,
    getMe,
    changePassword,
    requireAuth,
    getStudentProfile,
    updateStudentProfile,
    createComplaint,
    getMyComplaints,
    getAllComplaints,
    getComplaintById,
    updateComplaintStatus,
    assignComplaint,
    resolveComplaint,
    getComplaintUpdates,
    createHallTransferApplication,
    getMyTransferApplications,
    getAllTransferApplications,
    getProvostIncomingTransfers,
    dswReviewTransfer,
    verifyDocuments,
    forwardToProvost,
    provostApproveTransfer,
    rejectTransfer,
    allocateRoom,
    createCertificateRequest,
    getMyCertificateRequests,
    getAllCertificateRequests,
    getCertificateRequestById,
    verifyCertificateDocuments,
    directorApproveCertificate,
    markCertificateReady,
    markCertificateIssued,
    getAllHalls,
    getHallById,
    getRoomsByHall,
    getAvailableRooms,
    uploadFile,
    downloadFile,
    getMyNotifications,
    markNotificationRead,
    markAllNotificationsRead,
  };
}
