import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || '/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    // IMPORTANT: Do NOT set 'Content-Type': 'application/json' here globally.
    // Axios will automatically set 'multipart/form-data' when sending FormData.
    // If you need a default for non-file uploads, set it conditionally in the interceptor.
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // If the request data is FormData, let the browser/Axios handle the Content-Type.
  // Otherwise, explicitly set it to application/json for typical JSON payloads.
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type']; // Remove any default Content-Type
  } else {
    config.headers['Content-Type'] = 'application/json'; // Ensure JSON for other requests
  }

  return config;
});

// Handle response errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login'; // Redirect to login on unauthorized
    } else if (error.code === 'ERR_NETWORK' || !error.response) {
      // This handles cases where the server is completely down or unreachable
      console.error('Network error or server unreachable:', error);
      return Promise.reject(new Error('Server is currently unreachable. Please try again later.'));
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  // The register method now correctly sends FormData, and the interceptor handles the header
  register: (userData) => api.post('/auth/register', userData),
  getCurrentUser: () => api.get('/auth/me'),
  getSellerAnalytics: () => api.get('/users/seller/analytics'),
  // Home Plan Upload API
  uploadHomePlan: (fileData) => api.post('/users/home-plan-upload', fileData),
  getUserHomePlans: () => api.get('/users/home-plans'),
  deleteHomePlan: (id) => api.delete(`/users/home-plans/${id}`),
  // NEW: Electrical Drawing API
  saveElectricalDrawing: (fileName, drawingData) => api.post('/users/electrical-drawing', { fileName, drawingData }),
  getUserElectricalDrawings: () => api.get('/users/electrical-drawings'),
  deleteElectricalDrawing: (id) => api.delete(`/users/electrical-drawings/${id}`),
};

// Products API
export const productAPI = {
  getProducts: (params) => api.get('/products', { params }),
  getProduct: (id) => api.get(`/products/${id}`),
  getCategories: () => api.get('/products/categories/all'),
  createProduct: (productData) => api.post('/products', productData),
  updateProduct: (id, productData) => api.put(`/products/${id}`, productData), // NEW: Update product
  deleteProduct: (id) => api.delete(`/products/${id}`), // NEW: Delete product
  getMeasurementUnits: () => api.get('/products/measurement-units'),
  getBrands: () => api.get('/products/brands/all'),
  getColors: () => api.get('/products/colors/all'),
};

// Cart API
export const cartAPI = {
  getCart: () => api.get('/users/cart'),
  addToCart: (productId, quantity) => api.post('/users/cart', { productId, quantity }),
  updateQuantity: (productId, quantity) => api.put(`/users/cart/${productId}`, { quantity }),
  removeFromCart: (productId) => api.delete(`/users/cart/${productId}`),
};

// Orders API
export const orderAPI = {
  getOrders: (params) => api.get('/orders', { params }),
  getOrder: (id) => api.get(`/orders/${id}`),
  createOrder: (orderData) => api.post('/orders', orderData),
  getSellerOrders: (params) => api.get('/orders/seller', { params }),
  getSellerOrder: (id) => api.get(`/orders/seller/${id}`),
  // NEW: PDF Export functions
  exportOrderPdf: (orderId) => api.get(`/orders/export/${orderId}/pdf`, { responseType: 'blob' }),
  exportSellerOrdersPdf: () => api.get('/orders/seller/export/pdf', { responseType: 'blob' }),
};

// Admin API
export const adminAPI = {
  getUsers: (params) => api.get('/admin/users', { params }),
  getUser: (id) => api.get(`/admin/users/${id}`),
  verifyUser: (id, isVerified) => api.put(`/admin/users/${id}/verify`, { isVerified }),
  updateUserRole: (id, role) => api.put(`/admin/users/${id}/role`, { role }),
  getAllOrders: (params) => api.get('/admin/orders', { params }),
  getAdminOrder: (id) => api.get(`/admin/orders/${id}`),
  updateOrderStatus: (id, status) => api.put(`/admin/orders/${id}/status`, { status }),
  updateElectricianPrice: (productId, electricianPrice) => api.put(`/admin/products/${productId}/electrician-price`, { electricianPrice }),
  getAdminAnalytics: () => api.get('/admin/analytics'),
  // Measurement Unit Admin APIs
  getMeasurementUnits: () => api.get('/admin/measurement-units'),
  createMeasurementUnit: (unitData) => api.post('/admin/measurement-units', unitData),
  updateMeasurementUnit: (id, unitData) => api.put(`/admin/measurement-units/${id}`, unitData),
  deleteMeasurementUnit: (id) => api.delete(`/admin/measurement-units/${id}`),
  // Brand Admin APIs
  getBrands: () => api.get('/brands'),
  createBrand: (brandData) => api.post('/brands', brandData),
  updateBrand: (id, brandData) => api.put(`/brands/${id}`, brandData),
  deleteBrand: (id) => api.delete(`/brands/${id}`),
  // Color Admin APIs
  getColors: () => api.get('/colors'),
  createColor: (colorData) => api.post('/colors', colorData),
  updateColor: (id, colorData) => api.put(`/colors/${id}`, colorData),
  deleteColor: (id) => api.delete(`/colors/${id}`),
  // Category Admin APIs
  getCategories: () => api.get('/categories'),
  createCategory: (categoryData) => api.post('/categories', categoryData),
  updateCategory: (id, categoryData) => api.put(`/categories/${id}`, categoryData),
  deleteCategory: (id) => api.delete(`/categories/${id}`),
  // NEW: Admin PDF Export
  exportAllOrdersPdf: () => api.get('/admin/orders/export/pdf', { responseType: 'blob' }),
};

export default api;