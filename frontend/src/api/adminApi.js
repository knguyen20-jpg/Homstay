import axiosClient from './axiosClient.js'

export const userApi = {
  getProfile: () => axiosClient.get('/users/profile'),
  updateProfile: (payload) => axiosClient.put('/users/profile', payload),
  changePassword: (payload) => axiosClient.put('/users/password', payload),
  listUsers: (params) => axiosClient.get('/users', { params }),
  createUserByAdmin: (payload) => axiosClient.post('/users', payload),
  updateUserByAdmin: (id, payload) => axiosClient.patch(`/users/${id}`, payload),
  deleteUserByAdmin: (id) => axiosClient.delete(`/users/${id}`),
}

export const adminApi = {
  dashboard: () => axiosClient.get('/admin/dashboard'),
  revenueMonthly: () => axiosClient.get('/admin/revenue/monthly'),
  revenuePerHomestay: () => axiosClient.get('/admin/revenue/per-homestay'),
  revenueByOwner: () => axiosClient.get('/admin/revenue/by-owner'),
  occupancy: () => axiosClient.get('/admin/occupancy'),
}
