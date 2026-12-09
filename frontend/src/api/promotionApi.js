import axiosClient from './axiosClient.js'

export const promotionApi = {
  active: () => axiosClient.get('/promotions/active'),
  validate: (code) => axiosClient.get('/promotions/validate', { params: { code } }),
  list: () => axiosClient.get('/promotions'),
  create: (payload) => axiosClient.post('/promotions', payload),
  update: (id, payload) => axiosClient.put(`/promotions/${id}`, payload),
  remove: (id) => axiosClient.delete(`/promotions/${id}`),
}
