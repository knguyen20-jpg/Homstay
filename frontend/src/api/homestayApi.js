import axiosClient from './axiosClient.js'

export const homestayApi = {
  list: (params) => axiosClient.get('/homestays', { params }),
  detail: (id) => axiosClient.get(`/homestays/${id}`),
  create: (payload) => axiosClient.post('/homestays', payload),
  update: (id, payload) => axiosClient.put(`/homestays/${id}`, payload),
  remove: (id) => axiosClient.delete(`/homestays/${id}`),
  listStaffAssignments: (homestayId) =>
    axiosClient.get(homestayId ? `/homestays/${homestayId}/staff` : '/homestays/staff-assignments'),
  assignStaff: (homestayId, staffId) => axiosClient.post(`/homestays/${homestayId}/staff`, { staffId }),
  unassignStaff: (homestayId, staffId) => axiosClient.delete(`/homestays/${homestayId}/staff/${staffId}`),
}
