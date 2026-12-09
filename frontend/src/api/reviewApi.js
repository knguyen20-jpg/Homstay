import axiosClient from './axiosClient.js'

export const reviewApi = {
  featured: () => axiosClient.get('/reviews/featured'),
  byRoom: (roomId) => axiosClient.get(`/reviews/room/${roomId}`),
  byHomestay: (homestayId) => axiosClient.get(`/reviews/homestay/${homestayId}`),
  listAll: () => axiosClient.get('/reviews'),
  create: (payload) => axiosClient.post('/reviews', payload),
  update: (id, payload) => axiosClient.put(`/reviews/${id}`, payload),
  remove: (id) => axiosClient.delete(`/reviews/${id}`),
}
