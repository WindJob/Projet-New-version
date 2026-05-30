import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// ── Token refresh state ───────────────────────────────────────────────────────
let _refreshing = false;
let _queue = [];     // [{resolve, reject}] — requests waiting for a new token

const _processQueue = (err, token = null) => {
  _queue.forEach(p => (err ? p.reject(err) : p.resolve(token)));
  _queue = [];
};

const _clearSession = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('user');
  delete api.defaults.headers.common['Authorization'];
  window.location.href = '/login';
};

// ── Request interceptor — attach access token ─────────────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response interceptor — silent token refresh on 401 ───────────────────────
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;

    // Only handle 401 once per request, and skip the refresh endpoint itself
    if (error.response?.status !== 401 || original._retry) {
      return Promise.reject(error);
    }

    // Never attempt a refresh on auth endpoints — let the error reach the component
    const noRefreshUrls = ['/auth/login', '/auth/register', '/auth/google-login', '/auth/refresh'];
    if (noRefreshUrls.some((ep) => original.url?.includes(ep))) {
      return Promise.reject(error);
    }

    // If a refresh is already in progress, queue this request
    if (_refreshing) {
      return new Promise((resolve, reject) => {
        _queue.push({ resolve, reject });
      })
        .then((token) => {
          original.headers.Authorization = `Bearer ${token}`;
          return api(original);
        })
        .catch((err) => Promise.reject(err));
    }

    original._retry = true;
    _refreshing = true;

    const refreshToken = localStorage.getItem('refresh_token');
    if (!refreshToken) {
      _processQueue(error, null);
      _refreshing = false;
      _clearSession();
      return Promise.reject(error);
    }

    try {
      // Use plain axios to avoid triggering our own interceptor
      const res = await axios.post(`${API_URL}/auth/refresh`, {
        refresh_token: refreshToken,
      });

      const newAccess  = res.data.access_token;
      const newRefresh = res.data.refresh_token;

      localStorage.setItem('token', newAccess);
      localStorage.setItem('refresh_token', newRefresh);
      api.defaults.headers.common['Authorization'] = `Bearer ${newAccess}`;

      _processQueue(null, newAccess);
      original.headers.Authorization = `Bearer ${newAccess}`;
      return api(original);
    } catch (refreshErr) {
      _processQueue(refreshErr, null);
      _clearSession();
      return Promise.reject(refreshErr);
    } finally {
      _refreshing = false;
    }
  }
);

// ── Admin (/api/auth/* -> auth-service /*) — logs + reports ──────────────────
export const adminAPI = {
  getLogs:            (params)        => api.get('/auth/logs', { params }),
  getReports:         (params)        => api.get('/auth/reports', { params }),
  createReport:       (data)          => api.post('/auth/reports', data),
  updateReportStatus: (id, status)    => api.put(`/auth/reports/${id}/status`, { status }),
};

// ── Auth (/api/auth/* -> auth-service /*) ────────────────────────────────────
export const authAPI = {
  register:        (data)           => api.post('/auth/register', data),
  login:           (data)           => api.post('/auth/login', data),
  loginWithGoogle: (data)           => api.post('/auth/google-login', data),
  logout:          ()               => api.post('/auth/logout'),
  refresh:         (data)           => axios.post(`${API_URL}/auth/refresh`, data),
  getMe:           ()               => api.get('/auth/me'),
  getUsers:        (params)         => api.get('/auth/users', { params }),
  updateUserRole:  (id, role)       => api.put(`/auth/users/${id}/role`, { role }),
  deleteUser:      (id)             => api.delete(`/auth/users/${id}`),
  changePassword:  (id, data)       => api.put(`/auth/users/${id}/password`, data),
  updateProfile:   (id, data)       => api.put(`/auth/users/${id}/profile`, data),
  activateUser:    (id)             => api.put(`/auth/users/${id}/activate`),
};

// ── Users (/api/users/* -> user-service /*) ──────────────────────────────────
export const userAPI = {
  getProviders:          (params) => api.get('/users/providers', { params }),
  getProvider:           (id)     => api.get(`/users/providers/${id}`),
  getProviderByUser:     (userId) => api.get(`/users/providers/by-user/${userId}`),
  createProviderProfile: (data)   => api.post('/users/providers', data),
  updateProviderProfile: (id, data) => api.put(`/users/providers/${id}`, data),
  searchProviders:       (params) => api.get('/users/search/providers', { params }),
  getNearbyProviders:    (params) => api.get('/users/providers/nearby', { params }),
  geocodeAddress:        (address) => api.get('/users/geocode', { params: { address } }),
  createClientProfile:   (data)   => api.post('/users/clients', data),
  getClient:             (id)     => api.get(`/users/clients/${id}`),
  uploadDocument:        (data)   => api.post('/users/documents', data),
  getDocuments:          (userId) => api.get(`/users/users/${userId}/documents`),
};

// ── Categories (/api/categories/* -> category-service /*) ────────────────────
export const categoryAPI = {
  getCategories:    (params)        => api.get('/categories/categories', { params }),
  getCategory:      (id)            => api.get(`/categories/categories/${id}`),
  createCategory:   (data)          => api.post('/categories/categories', data),
  updateCategory:   (id, data)      => api.put(`/categories/categories/${id}`, data),
  updateCniPolicy:  (id, cni_only)  => api.patch(`/categories/categories/${id}/cni-policy`, { cni_only }),
  deleteCategory:   (id)            => api.delete(`/categories/categories/${id}`),
  getSubcategories: (params)        => api.get('/categories/subcategories', { params }),
  getSubcategory:   (id)            => api.get(`/categories/subcategories/${id}`),
  createSubcategory:(data)          => api.post('/categories/subcategories', data),
  updateSubcategory:(id, data)      => api.put(`/categories/subcategories/${id}`, data),
  deleteSubcategory:(id)            => api.delete(`/categories/subcategories/${id}`),
  getSkills:        (params)        => api.get('/categories/skills', { params }),
  createSkill:      (data)          => api.post('/categories/skills', data),
  deleteSkill:      (id)            => api.delete(`/categories/skills/${id}`),
  getCategoryTree:  ()              => api.get('/categories/tree'),
};

// ── Reviews (/api/reviews/* -> review-service /*) ────────────────────────────
export const reviewAPI = {
  getReviews:         (params)               => api.get('/reviews/reviews', { params }),
  getReview:          (id)                   => api.get(`/reviews/reviews/${id}`),
  createReview:       (data)                 => api.post('/reviews/reviews', data),
  deleteReview:       (id)                   => api.delete(`/reviews/reviews/${id}`),
  getProviderRating:  (providerId)           => api.get(`/reviews/providers/${providerId}/rating`),
  getProviderReviews: (providerId, params)   => api.get(`/reviews/providers/${providerId}/reviews`, { params }),
  getGlobalStats:     ()                     => api.get('/reviews/stats/global'),
};

// ── Messages (/api/messages/* -> messaging-service /*) ───────────────────────
export const messageAPI = {
  getConversations: (userId)          => api.get('/messages/conversations', { params: { user_id: userId } }),
  getConversation:  (convId)          => api.get(`/messages/conversations/${convId}`),
  createConversation:(data)           => api.post('/messages/conversations', data),
  getMessages:      (convId, params)  => api.get(`/messages/conversations/${convId}/messages`, { params }),
  sendMessage:      (data)            => api.post('/messages/messages', data),
  markAsRead:       (convId, userId)  => api.put(`/messages/conversations/${convId}/read-all`, null, { params: { user_id: userId } }),
  getUnreadCount:   (userId)          => api.get(`/messages/users/${userId}/unread-count`),
};

// ── Content (/api/content/* -> content-service /*) ───────────────────────────
export const contentAPI = {
  getPosts:    (params)           => api.get('/content/posts', { params }),
  getPost:     (id)               => api.get(`/content/posts/${id}`),
  createPost:  (data)             => api.post('/content/posts', data),
  updatePost:  (id, data)         => api.put(`/content/posts/${id}`, data),
  deletePost:  (id)               => api.delete(`/content/posts/${id}`),
  likePost:    (postId, userId)   => api.post(`/content/posts/${postId}/like`, null, { params: { user_id: userId } }),
  unlikePost:  (postId, userId)   => api.post(`/content/posts/${postId}/unlike`, null, { params: { user_id: userId } }),
  getComments: (postId)           => api.get(`/content/posts/${postId}/comments`),
  addComment:  (postId, data)     => api.post('/content/comments', { post_id: postId, ...data }),
  getImages:   (postId)           => api.get(`/content/posts/${postId}/images`),
  addImage:    (postId, data)     => api.post(`/content/posts/${postId}/images`, data),
  getVideos:   (postId)           => api.get(`/content/posts/${postId}/videos`),
  addVideo:    (postId, data)     => api.post(`/content/posts/${postId}/videos`, data),
};

// ── Payments (/api/payments/* -> payment-service /*) ─────────────────────────
export const paymentAPI = {
  getPlans:            ()                => api.get('/payments/plans'),
  getPlan:             (id)              => api.get(`/payments/plans/${id}`),
  getSubscriptions:    (userId, params)   => api.get('/payments/subscriptions', { params: { user_id: userId, ...params } }),
  getSubscription:     (id)              => api.get(`/payments/subscriptions/${id}`),
  createSubscription:  (data)            => api.post('/payments/subscriptions', data),
  cancelSubscription:  (id)              => api.put(`/payments/subscriptions/${id}/cancel`),
  renewSubscription:   (id)              => api.post(`/payments/subscriptions/${id}/renew`),
  getPayments:         (params)          => api.get('/payments/payments', { params }),
  createPlan:          (data)            => api.post('/payments/plans', data),
  updatePlan:          (id, data)        => api.put(`/payments/plans/${id}`, data),
  deletePlan:          (id)              => api.delete(`/payments/plans/${id}`),
  getRevenueStats:     ()                => api.get('/payments/stats/revenue'),
  // Mobile Money & Bank Transfer (Cameroon)
  initiatePayment:     (data)            => api.post('/payments/initiate', data),
  checkPayment:        (campayRef)       => api.get(`/payments/check/${campayRef}`),
  getConfig:           ()                => api.get('/payments/config'),
  getPublicConfig:     ()                => api.get('/payments/config/public'),
  updateConfig:        (configs)         => api.post('/payments/config', { configs }),
  confirmTransfer:     (paymentId)       => api.put(`/payments/${paymentId}/confirm-transfer`),
};

// ── Verification (/api/verification/* -> verification-ai-service /*) ─────────
export const verificationAPI = {
  submitRegistration: (formData) =>
    api.post('/verification/verify-provider-registration', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  uploadDocument:     (data)    => api.post('/verification/documents', data),
  getDocuments:       (userId, status) =>
    api.get('/verification/documents', { params: { user_id: userId, status } }),
  getDocument:        (id)      => api.get(`/verification/documents/${id}`),
  verifyDocument:     (id)      => api.post(`/verification/documents/${id}/verify`),
  getStatus:          (id)      => api.get(`/verification/documents/${id}/verification-status`),
  getSummary:         (userId)  => api.get(`/verification/users/${userId}/verification-summary`),
  checkRequired:      (userId, params) =>
    api.post('/verification/check-required-documents', null, { params: { user_id: userId, ...params } }),
};

// ── Notifications (/api/notifications/* -> notification-service /*) ──────────
export const notificationAPI = {
  getNotifications: (userId, params) =>
    api.get('/notifications/notifications', { params: { user_id: userId, ...params } }),
  createNotification: (data)    => api.post('/notifications/notifications', data),
  markAsRead:         (id)      => api.put(`/notifications/notifications/${id}/read`),
  markAllAsRead:      (userId)  =>
    api.put('/notifications/notifications/read-all', null, { params: { user_id: userId } }),
  deleteNotification: (id)      => api.delete(`/notifications/notifications/${id}`),
  getUnreadCount:     (userId)  => api.get(`/notifications/users/${userId}/unread-count`),
  getSummary:         (userId)  => api.get(`/notifications/users/${userId}/summary`),
};

// ── Chatbot (/api/chatbot/* -> chatbot-service /*) ───────────────────────────
export const chatbotAPI = {
  sendMessage:       (userId, message, conversationId) =>
    api.post('/chatbot/chat', { user_id: userId, message, conversation_id: conversationId }),
  getSuggestions:    ()                 => api.get('/chatbot/suggestions'),
  clearConversation: (conversationId)   => api.delete(`/chatbot/conversation/${conversationId}`),
};

// ── Missions (/api/missions/* -> mission-service /*) ─────────────────────────
export const missionAPI = {
  getMissions:    (params)           => api.get('/missions/missions', { params }),
  getMission:     (id)               => api.get(`/missions/missions/${id}`),
  createMission:  (data)             => api.post('/missions/missions', data),
  updateMission:  (id, data)         => api.put(`/missions/missions/${id}`, data),
  deleteMission:  (id)               => api.delete(`/missions/missions/${id}`),
  getClientStats: (clientId)         => api.get(`/missions/missions/stats/client/${clientId}`),
  getProposals:   (params)           => api.get('/missions/proposals', { params }),
  getProposal:    (id)               => api.get(`/missions/proposals/${id}`),
  createProposal: (data)             => api.post('/missions/proposals', data),
  updateProposal: (id, data)         => api.put(`/missions/proposals/${id}`, data),
  getProviderProposalStats: (id)     => api.get(`/missions/proposals/stats/provider/${id}`),
  getDeliverables: (missionId)       => api.get(`/missions/missions/${missionId}/deliverables`),
  addDeliverable:  (missionId, data) => api.post(`/missions/missions/${missionId}/deliverables`, data),
  toggleDeliverable: (mId, dId)      => api.put(`/missions/missions/${mId}/deliverables/${dId}/toggle`),
};

export default api;
