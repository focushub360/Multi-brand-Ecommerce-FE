/**
 * ==============================================================================
 * GROVE Fullstack REST API Client
 * ==============================================================================
 * Centralized HTTP client connecting the React frontend directly to the
 * production Express / MongoDB backend. Supports Bearer token authorization,
 * standardized payload unwrapping, query string serialization, and error parsing.
 * ==============================================================================
 */

const defaultApiBaseUrl = import.meta.env.DEV
  ? '/api/v1'
  : 'https://multi-brand-ecommerce-be.onrender.com/api/v1';
const rawBaseUrl = import.meta.env.VITE_API_URL || defaultApiBaseUrl;
const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');

// Unified & role-scoped token storage keys
export const TOKEN_STORAGE_KEY = 'grove_auth_token';
export const REFRESH_TOKEN_STORAGE_KEY = 'grove_refresh_token';
const ROLE_REFRESH_KEYS = {
  admin: 'grove_admin_refresh_token',
  dealer: 'grove_dealer_refresh_token',
  customer: 'grove_customer_refresh_token'
};

function mapBackendRole(backendRole) {
  if (backendRole === 'SUPER_ADMIN') return 'admin';
  if (backendRole === 'DEALER') return 'dealer';
  if (backendRole === 'USER') return 'customer';
  return null;
}

function getRefreshToken(role) {
  if (role && ROLE_REFRESH_KEYS[role]) {
    const roleToken = localStorage.getItem(ROLE_REFRESH_KEYS[role]);
    if (roleToken) return roleToken;
  }
  return localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
}

function setRefreshToken(token, role = null) {
  if (!token) return;
  if (role && ROLE_REFRESH_KEYS[role]) {
    localStorage.setItem(ROLE_REFRESH_KEYS[role], token);
  } else {
    localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, token);
  }
}

function isAdminEndpoint(ep) {
  return (
    ep.includes('/admin') ||
    ep.includes('/inventory/global') ||
    ep.includes('/dealer-locations') ||
    ep.includes('/payments') ||
    (ep.includes('/settlements') && !ep.includes('/my-settlements'))
  );
}

function isDealerEndpoint(ep) {
  return (
    !ep.includes('/admin') &&
    (ep.includes('/dealer') ||
      ep.includes('/inventory/my-inventory') ||
      ep.includes('/settlements/my-settlements') ||
      ep.includes('/analytics/dealer'))
  );
}

function isCustomerEndpoint(ep) {
  return (
    ep.includes('/my-orders') ||
    ep.includes('/cart') ||
    ep.includes('/wishlist') ||
    ep.includes('/addresses') ||
    ep.includes('/orders/checkout') ||
    ep.includes('/complaints/customer')
  );
}

/**
 * Retrieves the currently active authorization token.
 * Checks role-specific storage keys first to prevent cross-role token collisions.
 */
export function getAuthToken(targetEndpoint = '') {
  try {
    const ep = String(targetEndpoint || '').toLowerCase();
    const pathname = typeof window !== 'undefined' ? window.location.pathname.toLowerCase() : '';

    // 1. Admin endpoints or admin pages (when not explicitly dealer/customer endpoint)
    if (isAdminEndpoint(ep) || (!isDealerEndpoint(ep) && !isCustomerEndpoint(ep) && pathname.startsWith('/admin'))) {
      const adminToken = localStorage.getItem('grove_admin_token');
      if (adminToken) return adminToken;
      const admin = localStorage.getItem('grove_admin_user');
      if (admin) {
        const parsed = JSON.parse(admin);
        if (parsed.token) return parsed.token;
      }
    }

    // 2. Dealer endpoints or dealer pages
    if (isDealerEndpoint(ep) || (!isAdminEndpoint(ep) && !isCustomerEndpoint(ep) && pathname.startsWith('/dealer'))) {
      const dealerToken = localStorage.getItem('grove_dealer_token');
      if (dealerToken) return dealerToken;
      const dealer = localStorage.getItem('grove_dealer_user');
      if (dealer) {
        const parsed = JSON.parse(dealer);
        if (parsed.token) return parsed.token;
      }
    }

    // 3. Customer endpoints or customer account pages
    if (isCustomerEndpoint(ep) || pathname.startsWith('/account')) {
      const customerToken = localStorage.getItem('grove_customer_token');
      if (customerToken) return customerToken;
      const customer = localStorage.getItem('grove_current_user');
      if (customer) {
        const parsed = JSON.parse(customer);
        if (parsed.token) return parsed.token;
      }
    }

    const directToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (directToken) return directToken;

    // Fallbacks if token was stored in a session object
    const customer = localStorage.getItem('grove_current_user');
    if (customer) {
      const parsed = JSON.parse(customer);
      if (parsed.token) return parsed.token;
    }

    const dealer = localStorage.getItem('grove_dealer_user');
    if (dealer) {
      const parsed = JSON.parse(dealer);
      if (parsed.token) return parsed.token;
    }

    const admin = localStorage.getItem('grove_admin_user');
    if (admin) {
      const parsed = JSON.parse(admin);
      if (parsed.token) return parsed.token;
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Sets the active authentication token.
 */
export function setAuthToken(token, role = null) {
  if (!token) return;

  localStorage.setItem(TOKEN_STORAGE_KEY, token);

  if (role === 'admin') {
    localStorage.setItem('grove_admin_token', token);
  } else if (role === 'dealer') {
    localStorage.setItem('grove_dealer_token', token);
  } else if (role === 'user' || role === 'customer') {
    localStorage.setItem('grove_customer_token', token);
  }
}

export function clearAuthToken(role = null) {
  if (role === 'admin') {
    ['grove_admin_token', 'grove_admin_refresh_token', 'grove_admin_user'].forEach((k) => localStorage.removeItem(k));
    return;
  }
  if (role === 'dealer') {
    ['grove_dealer_token', 'grove_dealer_refresh_token', 'grove_dealer_user'].forEach((k) => localStorage.removeItem(k));
    return;
  }
  if (role === 'customer') {
    ['grove_customer_token', 'grove_customer_refresh_token', 'grove_current_user'].forEach((k) => localStorage.removeItem(k));
    return;
  }

  [
    TOKEN_STORAGE_KEY,
    REFRESH_TOKEN_STORAGE_KEY,
    'grove_admin_token',
    'grove_dealer_token',
    'grove_customer_token',
    'grove_admin_refresh_token',
    'grove_dealer_refresh_token',
    'grove_customer_refresh_token'
  ].forEach(key => localStorage.removeItem(key));
}

/**
 * Serializes an object into URL search parameters
 */
function buildQueryString(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      query.append(key, String(val));
    }
  });
  const str = query.toString();
  return str ? `?${str}` : '';
}

const refreshPromises = {
  admin: null,
  dealer: null,
  customer: null,
  default: null
};

function getAuthRole(targetEndpoint) {
  const endpoint = String(targetEndpoint || '').toLowerCase();
  const pathname = typeof window !== 'undefined' ? window.location.pathname.toLowerCase() : '';

  if (isAdminEndpoint(endpoint) || (!isDealerEndpoint(endpoint) && !isCustomerEndpoint(endpoint) && pathname.startsWith('/admin'))) {
    return 'admin';
  }
  if (isDealerEndpoint(endpoint) || (!isAdminEndpoint(endpoint) && !isCustomerEndpoint(endpoint) && pathname.startsWith('/dealer'))) {
    return 'dealer';
  }
  if (isCustomerEndpoint(endpoint) || pathname.startsWith('/account')) {
    return 'customer';
  }

  return null;
}

function updateStoredSessionToken(role, token) {
  const sessionKey = {
    admin: 'grove_admin_user',
    dealer: 'grove_dealer_user',
    customer: 'grove_current_user'
  }[role];
  if (!sessionKey) return;

  const rawSession = localStorage.getItem(sessionKey);
  if (!rawSession) return;

  try {
    const session = JSON.parse(rawSession);
    session.token = token;
    localStorage.setItem(sessionKey, JSON.stringify(session));
  } catch (error) {
    console.warn(`Could not update ${role} session token:`, error);
  }
}

async function refreshAccessToken(endpoint, failedToken) {
  const authRole = getAuthRole(endpoint);
  const lockKey = `grove-auth-refresh-${authRole || 'default'}`;

  const refreshUnderLock = async () => {
    const currentToken = getAuthToken(endpoint);
    if (currentToken && currentToken !== failedToken) return currentToken;

    const storedRefreshToken = getRefreshToken(authRole);
    const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh-token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({
        refreshToken: storedRefreshToken || undefined
      })
    });

    const refreshJson = await refreshRes.json().catch(() => null);
    if (!refreshRes.ok) {
      throw new Error(refreshJson?.message || 'Token refresh failed');
    }

    const newAccessToken = refreshJson?.data?.accessToken;
    if (!newAccessToken) {
      throw new Error('No access token returned');
    }

    setAuthToken(newAccessToken, authRole);
    updateStoredSessionToken(authRole, newAccessToken);

    if (refreshJson?.data?.refreshToken) {
      setRefreshToken(refreshJson.data.refreshToken, authRole);
    }

    return newAccessToken;
  };

  if (typeof navigator !== 'undefined' && navigator.locks?.request) {
    return navigator.locks.request(lockKey, refreshUnderLock);
  }

  return refreshUnderLock();
}

/**
 * Core HTTP Request Dispatcher
 */


/**
 * Core HTTP Request Dispatcher
 */
async function request(endpoint, options = {}) {
  const {
    skipAuth = false,
    _retry = false,
    ...fetchOptions
  } = options;

  const url = endpoint.startsWith('http')
    ? endpoint
    : `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const token = skipAuth ? null : getAuthToken(endpoint);

  const headers = {
    Accept: 'application/json',
    ...(fetchOptions.body && !(fetchOptions.body instanceof FormData)
      ? { 'Content-Type': 'application/json' }
      : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(fetchOptions.headers || {})
  };

  const config = {
    ...fetchOptions,
    headers,
    credentials: 'include'
  };

  if (
    fetchOptions.body &&
    typeof fetchOptions.body === 'object' &&
    !(fetchOptions.body instanceof FormData)
  ) {
    config.body = JSON.stringify(fetchOptions.body);
  }

  try {
    const res = await fetch(url, config);

    // Handle empty response
    if (res.status === 204) {
      return { success: true };
    }

    // Handle expired access token
    if (
      res.status === 401 &&
      token &&
      !skipAuth &&
      !_retry &&
      !endpoint.includes('/auth/login') &&
      !endpoint.includes('/auth/refresh-token')
    ) {
      const authRole = getAuthRole(endpoint);
      const roleKey = authRole || 'default';
      try {
        if (!refreshPromises[roleKey]) {
          refreshPromises[roleKey] = refreshAccessToken(endpoint, token).finally(() => {
            refreshPromises[roleKey] = null;
          });
        }

        const freshToken = await refreshPromises[roleKey];

        return await request(endpoint, {
          ...fetchOptions,
          _retry: true,
          headers: {
            ...fetchOptions.headers,
            Authorization: `Bearer ${freshToken}`
          }
        });
      } catch (refreshError) {
        console.error('GROVE TOKEN REFRESH ERROR:', refreshError);

        if (authRole) {
          clearAuthToken(authRole);
          if (typeof window !== 'undefined') {
            if (authRole === 'admin') window.dispatchEvent(new Event('grove_admin_auth_changed'));
            else if (authRole === 'dealer') window.dispatchEvent(new Event('grove_dealer_auth_changed'));
            else window.dispatchEvent(new Event('grove_auth_changed'));
          }
        } else {
          clearAuthToken();
          ['grove_current_user', 'grove_dealer_user', 'grove_admin_user']
            .forEach((key) => localStorage.removeItem(key));
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('grove_auth_changed'));
            window.dispatchEvent(new Event('grove_dealer_auth_changed'));
            window.dispatchEvent(new Event('grove_admin_auth_changed'));
          }
        }

        throw refreshError;
      }
    }

    // Parse response
    const data = await res.json().catch(() => null);

    // Handle API errors
    if (!res.ok) {
      if (import.meta.env.DEV) {
        console.error('GROVE API ERROR:', {
          method: config.method,
          status: res.status
        });
      }

      const message =
        data?.message ||
        data?.error ||
        (Array.isArray(data?.errors)
          ? data.errors.map((e) => e.message || String(e)).join(', ')
          : null) ||
        `HTTP Error ${res.status}: ${res.statusText}`;

      const error = new Error(message);

      error.status = res.status;
      error.code = data?.code;
      error.data = data;
      error.method = config.method;

      throw error;
    }

    return data;
  } catch (error) {
    if (import.meta.env.DEV) {
      console.error('GROVE REQUEST FAILED:', {
        method: config.method,
        status: error.status,
        message: error.message
      });
    }

    throw error;
  }
}



export const apiClient = {
  // Authenticated GET
  get: (endpoint, params, headers) =>
    request(
      `${endpoint}${buildQueryString(params)}`,
      {
        method: 'GET',
        headers
      }
    ),

  // Public GET - no Bearer token
  getPublic: (endpoint, params, headers) =>
    request(
      `${endpoint}${buildQueryString(params)}`,
      {
        method: 'GET',
        headers,
        skipAuth: true
      }
    ),

  post: (endpoint, body, headers) =>
    request(endpoint, {
      method: 'POST',
      body,
      headers
    }),

  put: (endpoint, body, headers) =>
    request(endpoint, {
      method: 'PUT',
      body,
      headers
    }),

  patch: (endpoint, body, headers) =>
    request(endpoint, {
      method: 'PATCH',
      body,
      headers
    }),

  delete: (endpoint, headers) =>
    request(endpoint, {
      method: 'DELETE',
      headers
    })
};

/* ==========================================================================
   MODULE-SPECIFIC API CONSUMPTION METHODS
   ========================================================================== */

/**
 * 1. Authentication APIs
 */
export const authApi = {
  login: async (email, password) => {
    const res = await apiClient.post('/auth/login', { email, password });
    const role = mapBackendRole(res?.data?.user?.role);
    if (res?.data?.accessToken) {
      setAuthToken(res.data.accessToken, role);
    }
    if (res?.data?.refreshToken) {
      setRefreshToken(res.data.refreshToken, role);
    }
    return res.data;
  },

  register: async (userData) => {
    const res = await apiClient.post('/auth/register', userData);
    const role = mapBackendRole(res?.data?.user?.role) || 'customer';
    if (res?.data?.accessToken) {
      setAuthToken(res.data.accessToken, role);
    }
    if (res?.data?.refreshToken) {
      setRefreshToken(res.data.refreshToken, role);
    }
    return res.data;
  },

  getMe: async () => {
    const res = await apiClient.get('/auth/me');
    return res.data;
  },

  logout: async () => {
    try {
      await apiClient.post('/auth/logout');
    } finally {
      clearAuthToken();
    }
  },

  firstTimePassword: async (newPassword, confirmPassword) => {
    const res = await apiClient.post('/auth/first-time-password', {
      newPassword,
      confirmPassword
    });
    return res.data;
  },

  changePassword: async (currentPassword, newPassword, confirmPassword) => {
    const res = await apiClient.post('/auth/change-password', {
      currentPassword,
      newPassword,
      confirmPassword
    });
    return res.data;
  },

  sendForgotPasswordCode: async (email) => {
    return await apiClient.post('/auth/forgot-password/send-code', { email });
  },

  verifyForgotPasswordCode: async (email, code) => {
    return await apiClient.post('/auth/forgot-password/verify-code', { email, code });
  },

  resetForgotPassword: async ({ email, code, newPassword, confirmPassword }) => {
    return await apiClient.post('/auth/forgot-password/reset', {
      email,
      code,
      newPassword,
      confirmPassword
    });
  },

  registerDealer: async (applicationData) => {
    const res = await apiClient.post('/dealers/apply', applicationData);
    return res.data;
  }
};

/**
 * 2. Products APIs
 */
export const productsApi = {
  getAll: async (params = {}) => {
    const res = await apiClient.get('/products', params);
    return res.data;
  },

  getByIdOrSlug: async (idOrSlug) => {
    const res = await apiClient.get(`/products/${idOrSlug}`);
    return res.data;
  },

  getMyProducts: async (params = {}) => {
    const res = await apiClient.get('/products/dealer/my-products', params);
    return res.data;
  },

  create: async (productData) => {
    const res = await apiClient.post('/products', productData);
    return res.data;
  },

  update: async (id, updateData) => {
    const res = await apiClient.put(`/products/${id}`, updateData);
    return res.data;
  },

  delete: async (id) => {
    const res = await apiClient.delete(`/products/${id}`);
    return res.data;
  }
};

/**
 * 3. Categories APIs
 */

export const categoriesApi = {
  // Customer - public categories
  getAll: async () => {
    const res = await apiClient.getPublic('/categories');
    return res.data;
  },

  // Admin - all categories including inactive
  getAllAdmin: async () => {
    const res = await apiClient.get('/categories/admin/all');
    return res.data;
  },

  // Public category details
  getBySlug: async (slug) => {
    const res = await apiClient.getPublic(
      `/categories/${encodeURIComponent(slug)}`
    );
    return res.data;
  },

  // Admin built-in category governance (edit, activate/deactivate, add/edit subcategories)
  update: async (id, updateData) => {
    const res = await apiClient.put(
      `/categories/${id}`,
      updateData
    );
    return res.data;
  },

  addSubcategory: async (id, subcategory) => {
    const res = await apiClient.post(
      `/categories/${id}/subcategories`,
      subcategory
    );
    return res.data;
  },

  updateSubcategory: async (id, subId, subcategory) => {
    const res = await apiClient.put(
      `/categories/${encodeURIComponent(id)}/subcategories/${encodeURIComponent(subId)}`,
      subcategory
    );
    return res.data;
  }
};


/**
 * 4. Orders APIs
 */
export const ordersApi = {
  checkout: async (orderPayload) => {
    const res = await apiClient.post('/orders/checkout', orderPayload);
    return res.data;
  },

  getMyOrders: async () => {
    const res = await apiClient.get('/orders/my-orders');
    return res.data;
  },

  getMyOrderById: async (orderId) => {
    const res = await apiClient.get(`/orders/my-orders/${orderId}`);
    return res.data;
  },

  cancelOrder: async (orderId, reason = 'Customer request') => {
    const res = await apiClient.post(`/orders/my-orders/${orderId}/cancel`, { reason });
    return res.data;
  },

  requestReturn: async (orderId, { productId, requestedAction, reason, comments = '' }) => {
    const res = await apiClient.post(`/orders/my-orders/${orderId}/return`, {
      productId,
      ...(requestedAction ? { requestedAction } : {}),
      reason,
      comments
    });
    return res.data;
  },

  getDealerOrders: async () => {
    const res = await apiClient.get('/orders/dealer/my-orders');
    return res.data;
  },

  getDealerOrderById: async (id) => {
    const res = await apiClient.get(`/orders/dealer/my-orders/${id}`);
    return res.data;
  },

  updateDealerOrderStatus: async (id, statusData) => {
    const res = await apiClient.patch(`/orders/dealer/my-orders/${id}/status`, statusData);
    return res.data;
  },

  getAdminOrders: async () => {
    const res = await apiClient.get('/orders/admin');
    return res.data;
  },

  getAdminOrderById: async (id) => {
    const res = await apiClient.get(`/orders/admin/${id}`);
    return res.data;
  }
};

/**
 * 5. Delivery Addresses APIs
 */
export const addressesApi = {
  getAll: async () => {
    const res = await apiClient.get('/addresses');
    return res.data;
  },

  create: async (addressData) => {
    const res = await apiClient.post('/addresses', addressData);
    return res.data;
  },

  update: async (id, addressData) => {
    const res = await apiClient.put(`/addresses/${id}`, addressData);
    return res.data;
  },

  delete: async (id) => {
    const res = await apiClient.delete(`/addresses/${id}`);
    return res.data;
  },

  setDefault: async (id) => {
    const res = await apiClient.patch(`/addresses/${id}/default`);
    return res.data;
  },

  reverseGeocode: async (lat, lng) => {
    const res = await apiClient.getPublic('/addresses/reverse-geocode', { lat, lng });
    return res.data;
  }
};

/**
 * 6. Cart APIs
 */
export const cartApi = {
  get: async () => {
    const res = await apiClient.get('/cart');
    return res.data;
  },

  addItem: async (productId, quantity = 1, variantLabel = '') => {
    const res = await apiClient.post('/cart/items', { productId, quantity, variantLabel });
    return res.data;
  },

  updateQty: async (productId, quantity, variantLabel = '') => {
    const res = await apiClient.patch(`/cart/items/${productId}`, { quantity, variantLabel });
    return res.data;
  },

  removeItem: async (productId, variantLabel = '') => {
    const query = variantLabel ? `?variantLabel=${encodeURIComponent(variantLabel)}` : '';
    const res = await apiClient.delete(`/cart/items/${productId}${query}`);
    return res.data;
  },

  clear: async () => {
    const res = await apiClient.delete('/cart');
    return res.data;
  }
};

/**
 * 7. Wishlist APIs
 */
export const wishlistApi = {
  get: async () => {
    const res = await apiClient.get('/wishlist');
    return res.data;
  },

  toggle: async (productId) => {
    const res = await apiClient.post('/wishlist/toggle', { productId });
    return res.data;
  },

  remove: async (productId) => {
    const res = await apiClient.delete(`/wishlist/${productId}`);
    return res.data;
  }
};

/**
 * 7b. Customer Support Ticket APIs
 */
export const customerSupportApi = {
  createTicket: async (ticketData) => {
    const res = await apiClient.post('/complaints', ticketData);
    return res.data;
  },
  getMyTickets: async () => {
    const res = await apiClient.get('/complaints/my-tickets');
    return res.data;
  },
  replyToTicket: async (ticketId, text, attachments = []) => {
    const res = await apiClient.post(`/complaints/${ticketId}/messages`, { text, attachments });
    return res.data;
  },
  reopenTicket: async (ticketId, reason = '') => {
    const res = await apiClient.post(`/complaints/${ticketId}/reopen`, { reason });
    return res.data;
  },
  getNotifications: async () => {
    const res = await apiClient.get('/complaints/customer/notifications');
    return res.data;
  },
  markNotificationRead: async (id) => {
    const res = await apiClient.patch(`/complaints/customer/notifications/${id}/read`);
    return res.data;
  }
};

/**
 * 8. Dealer Operations APIs
 */
export const dealerApi = {
  getProfile: async () => {
    const res = await apiClient.get('/dealers/profile');
    return res.data;
  },

  recordSync: async (target = 'all') => {
    const res = await apiClient.post('/dealers/sync', { target });
    return res.data;
  },

  updateStoreSettings: async (settings) => {
    const res = await apiClient.put('/dealers/store-settings', settings);
    return res.data;
  },

  verifyBankDetails: async (bankData) => {
    const res = await apiClient.put('/dealers/bank-details/verify', bankData);
    return res.data;
  },

  submitOnboardingBankDetails: async (bankData) => {
    const res = await apiClient.put('/dealers/onboarding/bank-details', bankData);
    return res.data;
  },

  confirmOnboarding: async () => {
    const res = await apiClient.post('/dealers/onboarding/confirm');
    return res.data;
  },

  getInventory: async () => {
    const res = await apiClient.get('/inventory/my-inventory');
    return res.data;
  },

  adjustStock: async (productId, payload) => {
    const res = await apiClient.patch(`/inventory/${productId}/stock`, payload);
    return res.data;
  },

  getSettlements: async () => {
    const res = await apiClient.get('/settlements/my-settlements');
    return res.data;
  },

  getAnalytics: async (range = '30D') => {
    const res = await apiClient.get(`/analytics/dealer?range=${range}`);
    return res.data;
  },

  createSupportTicket: async (ticketData) => {
    const res = await apiClient.post('/complaints', ticketData);
    return res.data;
  },

  getMySupportTickets: async () => {
    const res = await apiClient.get('/complaints/my-tickets');
    return res.data;
  },

  replyToSupportTicket: async (ticketId, text, attachments = []) => {
    const res = await apiClient.post(`/complaints/${ticketId}/messages`, { text, attachments });
    return res.data;
  },

  reopenSupportTicket: async (ticketId, reason = '') => {
    const res = await apiClient.post(`/complaints/${ticketId}/reopen`, { reason });
    return res.data;
  },

  getDealerNotifications: async () => {
    const res = await apiClient.get('/complaints/dealer/notifications');
    return res.data;
  },

  markDealerNotificationRead: async (id) => {
    const res = await apiClient.patch(`/complaints/dealer/notifications/${id}/read`);
    return res.data;
  },

  markAllDealerNotificationsRead: async () => {
    const res = await apiClient.patch('/complaints/dealer/notifications/mark-all-read');
    return res.data;
  }
};

/**
 * 9. Admin Platform APIs
 */
export const adminApi = {
  getOverview: async () => {
    const res = await apiClient.get('/analytics/admin');
    return res.data;
  },

  getProducts: async (params = {}) => {
    const res = await apiClient.get('/products/admin', params);
    return res.data;
  },
  updateProduct: async (id, payload) => {
    const res = await apiClient.put(`/products/admin/${id}`, payload);
    return res.data;
  },
  deleteProduct: async (id) => {
    const res = await apiClient.delete(`/products/admin/${id}`);
    return res.data;
  },
  adjustInventoryStock: async (productId, payload) => {
    const res = await apiClient.patch(`/inventory/admin/${productId}/stock`, payload);
    return res.data;
  },
  getInventoryTransactions: async (params = {}) => {
    const res = await apiClient.get('/inventory/admin/transactions', params);
    return res.data;
  },

  getDealers: async (params = {}) => {
    const res = await apiClient.get('/admin/dealers', params);
    return res.data;
  },

  getDealerById: async (id) => {
    const res = await apiClient.get(`/admin/dealers/${id}`);
    return res.data;
  },

  updateDealer: async (id, payload) => {
    const res = await apiClient.put(`/admin/dealers/${id}`, payload);
    return res.data;
  },
  resetDealerCredentials: async (id) => {
    const res = await apiClient.post(`/admin/dealers/${id}/reset-credentials`);
    return res.data;
  },

  approveDealer: async (id, payload = {}) => {
    const res = await apiClient.post(`/admin/dealers/${id}/approve`, payload);
    return res.data;
  },

  verifyDealerKyc: async (id, payload = {}) => {
    const res = await apiClient.patch(`/admin/dealers/${id}/verify-kyc`, payload);
    return res.data;
  },

  rejectDealer: async (id, reason) => {
    const res = await apiClient.post(`/admin/dealers/${id}/reject`, { reason });
    return res.data;
  },

  toggleDealerStatus: async (id, status, reason = '') => {
    const res = await apiClient.patch(`/admin/dealers/${id}/status`, { status, reason });
    return res.data;
  },

  getInventory: async () => {
    const res = await apiClient.get('/inventory/global');
    return res.data;
  },

  getLocations: async () => {
    const res = await apiClient.get('/dealer-locations');
    return res.data;
  },
  createLocation: async (payload) => {
    const res = await apiClient.post('/dealer-locations', payload);
    return res.data;
  },
  updateLocation: async (id, payload) => {
    const res = await apiClient.put(`/dealer-locations/${id}`, payload);
    return res.data;
  },
  deleteLocation: async (id) => {
    const res = await apiClient.delete(`/dealer-locations/${id}`);
    return res.data;
  },

  getPayments: async () => {
    const res = await apiClient.get('/payments');
    return res.data;
  },

  getSettlements: async () => {
    const res = await apiClient.get('/settlements');
    return res.data;
  },

  getComplaints: async (params = {}) => {
    const res = await apiClient.get('/complaints/admin/all', params);
    return res.data;
  },

  updateComplaintStatus: async (ticketId, status, note = '', reason = '') => {
    const res = await apiClient.patch(`/complaints/admin/${ticketId}/status`, { status, note, reason });
    return res.data;
  },
  replyToComplaint: async (ticketId, text, internalNote = false, status = null, attachments = []) => {
    const res = await apiClient.post(`/complaints/admin/${ticketId}/replies`, {
      text,
      internalNote,
      ...(status ? { status } : {}),
      attachments: attachments || []
    });
    return res.data;
  },

  getAuditLogs: async () => {
    const res = await apiClient.get('/admin/audit-logs');
    return res.data;
  },

  getSettings: async () => {
    const res = await apiClient.get('/admin/settings');
    return res.data;
  },

  updateSettings: async (settings) => {
    const res = await apiClient.put('/admin/settings', settings);
    return res.data;
  },

 

  getNotifications: async () => {
    const res = await apiClient.get('/admin/notifications');
    return res.data;
  },

  getNotificationCounts: async () => {
    const res = await apiClient.get('/admin/notifications/counts');
    return res.data;
  },

  markNotificationAsRead: async (id) => {
    const res = await apiClient.patch(`/admin/notifications/${id}/read`);
    return res.data;
  },

  markAllNotificationsAsRead: async () => {
    const res = await apiClient.patch('/admin/notifications/mark-all-read');
    return res.data;
  },

  // ADMIN BUYER MANAGEMENT
  getUsers: async (params = {}) => {
    const res = await apiClient.get('/admin/users', params);
    return res;
  },
  getUserStats: async () => {
  const res = await apiClient.get('/admin/users/stats');
  return res.data;
},

getUserById: async (id) => {
  const res = await apiClient.get(`/admin/users/${id}`);
  return res.data;
},

  updateUserStatus: async (id, status) => {
    return await apiClient.patch(`/admin/users/${id}/status`, { status });
  },

  deleteUser: async (id) => {
    return await apiClient.delete(`/admin/users/${id}`);
  },
};

/**
 * Product Reviews, Ratings, Likes & Replies API
 */
export const reviewsApi = {
  getByProduct: async (productId) => {
    const res = await apiClient.get(`/reviews/product/${encodeURIComponent(productId)}`);
    return res.data;
  },

  getByOrder: async (orderNumber) => {
    const res = await apiClient.get(`/reviews/my-order/${encodeURIComponent(orderNumber)}`);
    return res.data;
  },

  create: async (payload) => {
    const res = await apiClient.post('/reviews', payload);
    return res.data;
  },

  update: async (reviewId, payload) => {
    const res = await apiClient.patch(`/reviews/${encodeURIComponent(reviewId)}`, payload);
    return res.data;
  },

  remove: async (reviewId) => {
    const res = await apiClient.delete(`/reviews/${encodeURIComponent(reviewId)}`);
    return res.data;
  },

  toggleLike: async (reviewId) => {
    const res = await apiClient.post(`/reviews/${encodeURIComponent(reviewId)}/like`, {});
    return res.data;
  },

  addReply: async (reviewId, comment) => {
    const res = await apiClient.post(`/reviews/${encodeURIComponent(reviewId)}/replies`, { comment });
    return res.data;
  },

  getDealerReviews: async () => {
    const res = await apiClient.get('/reviews/dealer');
    return res.data;
  },

  getAdminReviews: async () => {
    const res = await apiClient.get('/reviews/admin');
    return res.data;
  },

  requestDelete: async (reviewId, reason = '') => {
    const res = await apiClient.post(`/reviews/${encodeURIComponent(reviewId)}/request-delete`, { reason });
    return res.data;
  },

  requestDeleteReply: async (reviewId, replyId, reason = '') => {
    const res = await apiClient.post(
      `/reviews/${encodeURIComponent(reviewId)}/replies/${encodeURIComponent(replyId)}/request-delete`,
      { reason }
    );
    return res.data;
  },

  deleteReply: async (reviewId, replyId) => {
    const res = await apiClient.delete(
      `/reviews/${encodeURIComponent(reviewId)}/replies/${encodeURIComponent(replyId)}`
    );
    return res.data;
  },

  rejectDelete: async (reviewId) => {
    const res = await apiClient.post(`/reviews/${encodeURIComponent(reviewId)}/reject-delete`, {});
    return res.data;
  },

  rejectDeleteReply: async (reviewId, replyId) => {
    const res = await apiClient.post(
      `/reviews/${encodeURIComponent(reviewId)}/replies/${encodeURIComponent(replyId)}/reject-delete`,
      {}
    );
    return res.data;
  }
};

export default apiClient;
