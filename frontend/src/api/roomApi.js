import axiosClient from './axiosClient.js'

export const roomApi = {
  list: (params) => axiosClient.get('/rooms', { params }),
  detail: (id) => axiosClient.get(`/rooms/${id}`),
  checkAvailability: (id, params) => axiosClient.get(`/rooms/${id}/availability`, { params }),
  bookedDates: (id) => axiosClient.get(`/rooms/${id}/booked-dates`),
  types: () => axiosClient.get('/rooms/types'),
  amenities: () => axiosClient.get('/rooms/amenities'),
  create: (payload) => axiosClient.post('/rooms', payload),
  update: (id, payload) => axiosClient.put(`/rooms/${id}`, payload),
  remove: (id) => axiosClient.delete(`/rooms/${id}`),
}
