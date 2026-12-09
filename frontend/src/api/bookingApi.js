import axiosClient from './axiosClient.js'

export const bookingApi = {
  create: (payload) => axiosClient.post('/bookings', payload),
  myBookings: (params) => axiosClient.get('/bookings/my', { params }),
  listAll: (params) => axiosClient.get('/bookings', { params }),
  detail: (id) => axiosClient.get(`/bookings/${id}`),
  cancel: (id) => axiosClient.patch(`/bookings/${id}/cancel`),
  updateStatus: (id, status) => axiosClient.patch(`/bookings/${id}/status`, { status }),
  pay: (id, payload) => axiosClient.post(`/bookings/${id}/payment`, payload),
  updatePayment: (id, payload) => axiosClient.patch(`/bookings/${id}/payment`, payload),
  addServices: (id, services) => axiosClient.post(`/bookings/${id}/services`, { services }),
}
