import axios from 'axios';

const API = axios.create({ baseURL: 'http://localhost:5000/api' });

API.interceptors.request.use(config => {
  const token = localStorage.getItem('ci_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

API.interceptors.response.use(response => response, error => {
  if (error.response?.status === 401) {
    localStorage.removeItem('ci_token');
    localStorage.removeItem('ci_user');
    window.location.href = '/login';
  }
  return Promise.reject(error);
});

export const signup           = d  => API.post('/auth/signup', d);
export const login            = d  => API.post('/auth/login', d);
export const forgotPwd        = d  => API.post('/auth/forgot-password', d);
export const verifyOTP        = d  => API.post('/auth/verify-otp', d);
export const getProfile       = () => API.get('/auth/profile');
export const getProducts      = p  => API.get('/products', { params: p });
export const getProduct       = id => API.get(`/products/${id}`);
export const createProduct    = d  => API.post('/products', d, { headers: { 'Content-Type': 'multipart/form-data' } });
export const updateProduct    = (id,d) => API.put(`/products/${id}`, d, { headers: { 'Content-Type': 'multipart/form-data' } });
export const deleteProduct    = id => API.delete(`/products/${id}`);
export const getCategories    = () => API.get('/products/categories');
export const getReceipts      = () => API.get('/receipts');
export const createReceipt    = d  => API.post('/receipts', d);
export const getDeliveries    = () => API.get('/deliveries');
export const createDelivery   = d  => API.post('/deliveries', d);
export const getTransfers     = () => API.get('/transfers');
export const createTransfer   = d  => API.post('/transfers', d);
export const getAdjustments   = () => API.get('/adjustments');
export const createAdjustment = d  => API.post('/adjustments', d);
export const getDashboard     = () => API.get('/dashboard');
export const getWarehouses    = () => API.get('/warehouses');
export const createWarehouse  = d  => API.post('/warehouses', d);
export const deleteWarehouse  = id => API.delete(`/warehouses/${id}`);

export default API;
