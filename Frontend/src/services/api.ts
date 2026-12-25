import axios, { AxiosInstance, AxiosError } from 'axios';

const API_BASE_URL = 'http://localhost:8080/api';

// Create axios instance
const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('jwt_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('jwt_token');
      localStorage.removeItem('user');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

export default apiClient;

// ─── Auth API ────────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data: any) => apiClient.post('/auth/register', data),
  login: (email: string, password: string) =>
    apiClient.post('/auth/login', { email, password }),
  health: () => apiClient.get('/auth/health'),
};

// ─── Course API ───────────────────────────────────────────────────────────────
export const courseAPI = {
  createCourse: (data: any) => apiClient.post('/teacher/courses', data),
  getTeacherCourses: () => apiClient.get('/teacher/courses'),
  getCourseById: (courseId: string) => apiClient.get(`/courses/${courseId}`),
  getInstitutionCourses: (institutionId: string) =>
    apiClient.get(`/courses/institution/${institutionId}`),
  enrollStudent: (courseId: string) =>
    apiClient.post(`/courses/${courseId}/enroll`),
  getStudentEnrollments: () => apiClient.get('/courses/student/enrolled'),
  updateProgress: (enrollmentId: string, progress: number) =>
    apiClient.put(`/courses/${enrollmentId}/progress?progress=${progress}`),
};

// ─── Teacher API ──────────────────────────────────────────────────────────────
export const teacherAPI = {
  getTeacherCourses: () => apiClient.get('/teacher/courses'),
  uploadMaterial: async (formData: FormData) => {
    const token = localStorage.getItem('jwt_token');
    const res = await fetch(`${API_BASE_URL}/teacher/upload`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: formData,
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw { response: { data: { message: err.message || "Failed to upload" } } };
    }
    return { data: await res.json() };
  },
  getCourseMaterials: (courseId: string) =>
    apiClient.get(`/teacher/courses/${courseId}/materials`),
  deleteMaterial: (courseId: string, materialId: string) =>
    apiClient.delete(`/teacher/courses/${courseId}/materials/${materialId}`),
  getCourseStudents: (courseId: string) =>
    apiClient.get(`/teacher/courses/${courseId}/students`),

  // Assignments
  getAssignmentsByCourse: (courseId: string) =>
    apiClient.get(`/teacher/assignments/course/${courseId}`),
  getAssignmentById: (assignmentId: string) =>
    apiClient.get(`/teacher/assignments/${assignmentId}`),
  createAssignment: (data: any) =>
    apiClient.post(`/teacher/assignments`, data),
  updateAssignment: (assignmentId: string, data: any) =>
    apiClient.put(`/teacher/assignments/${assignmentId}`, data),
  deleteAssignment: (assignmentId: string) =>
    apiClient.delete(`/teacher/assignments/${assignmentId}`),
  getAssignmentSubmissions: (assignmentId: string) =>
    apiClient.get(`/teacher/assignments/${assignmentId}/submissions`),
  gradeSubmission: (assignmentId: string, submissionId: string, data: any) =>
    apiClient.post(`/teacher/assignments/${assignmentId}/submissions/${submissionId}/grade`, data),
};

// ─── Manager API ──────────────────────────────────────────────────────────────
export const managerAPI = {
  getStats: () => apiClient.get('/manager/stats'),
  getAnalytics: () => apiClient.get('/manager/analytics'),

  // Users
  getUsers: (params?: { role?: string; search?: string; page?: number; size?: number }) =>
    apiClient.get('/manager/users', { params }),
  createUser: (data: any) => apiClient.post('/manager/users', data),
  updateUser: (userId: string, data: any) => apiClient.put(`/manager/users/${userId}`, data),
  deleteUser: (userId: string) => apiClient.delete(`/manager/users/${userId}`),

  // Courses
  getAllCourses: (params?: { search?: string; page?: number; size?: number }) =>
    apiClient.get('/manager/courses', { params }),
  createCourse: (data: any) => apiClient.post('/manager/courses', data),
  updateCourse: (courseId: string, data: any) => apiClient.put(`/manager/courses/${courseId}`, data),
  deleteCourse: (courseId: string) => apiClient.delete(`/manager/courses/${courseId}`),

  // Teachers list (for course allocation dropdown)
  getTeachers: () => apiClient.get('/manager/teachers'),
};

// ─── User / Profile API ───────────────────────────────────────────────────────
export const userAPI = {
  getProfile: () => apiClient.get('/user/profile'),
  updateProfile: (data: { firstName: string; lastName: string }) =>
    apiClient.put('/user/profile', data),
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    apiClient.put('/user/change-password', data),
};

// ─── Student Assignments API ──────────────────────────────────────────────────
export const studentAssignmentAPI = {
  getAssignments: () =>
    apiClient.get('/student/assignments'),
  getAssignmentDetail: (assignmentId: string) =>
    apiClient.get(`/student/assignments/${assignmentId}`),
  getStudentSubmission: (assignmentId: string) =>
    apiClient.get(`/student/assignments/${assignmentId}/submission`),
  submitAssignment: async (assignmentId: string, formData: FormData) => {
    const token = localStorage.getItem('jwt_token');
    const res = await fetch(`${API_BASE_URL}/student/assignments/${assignmentId}/submit`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: formData,
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw { response: { data: { message: err.message || "Failed to submit" } } };
    }
    return { data: await res.json() };
  },
};

// ─── SUPER ADMIN API ───────────────────────────────────────────────────────────
export const superAdminAPI = {
  getSystemMetrics: () => apiClient.get('/admin/metrics'),
  getInstitutions: () => apiClient.get('/admin/institutions'),
  registerInstitution: (data: any) => apiClient.post('/admin/institutions', data),
  updateInstitutionStatus: (id: string, status: string) =>
    apiClient.put(`/admin/institutions/${id}/status`, { status }),
  getGlobalUsers: (search?: string) =>
    apiClient.get('/admin/users', { params: { search, size: 50 } }),
  deleteGlobalUser: (id: string) => apiClient.delete(`/admin/users/${id}`),
  getSecurityLogs: () => apiClient.get('/admin/logs'),
};
