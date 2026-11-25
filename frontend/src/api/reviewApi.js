import axiosClient from './axiosClient.js'

export const reviewApi = {
  byRoom: (roomId) => axiosClient.get(`/reviews/room/${roomId}`),
  byHomestay: (homestayId) => axiosClient.get(`/reviews/homestay/${homestayId}`),
  listAll: () => axiosClient.get('/reviews'),
  create: (payload) => axiosClient.post('/reviews', payload),
  remove: (id) => axiosClient.delete(`/reviews/${id}`),
}
