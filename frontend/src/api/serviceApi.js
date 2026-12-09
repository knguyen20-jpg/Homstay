import axiosClient from './axiosClient.js'

export const serviceApi = {
  list: (params) => axiosClient.get('/services', { params }),
  create: (payload) => axiosClient.post('/services', payload),
  update: (id, payload) => axiosClient.put(`/services/${id}`, payload),
  remove: (id) => axiosClient.delete(`/services/${id}`),
}
