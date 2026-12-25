// Token management utilities
export const tokenUtils = {
  saveToken: (token: string) => {
    localStorage.setItem('jwt_token', token);
  },

  getToken: () => {
    return localStorage.getItem('jwt_token');
  },

  removeToken: () => {
    localStorage.removeItem('jwt_token');
  },

  isTokenExpired: () => {
    const token = localStorage.getItem('jwt_token');
    return !token;
  },
};

// User storage utilities
export const userUtils = {
  saveUser: (user: any) => {
    localStorage.setItem('user', JSON.stringify(user));
  },

  getUser: () => {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },

  removeUser: () => {
    localStorage.removeItem('user');
  },

  getUserRole: () => {
    const user = userUtils.getUser();
    return user ? user.role : null;
  },
};

// Auth state management
export const authUtils = {
  isAuthenticated: () => {
    return !!localStorage.getItem('jwt_token');
  },

  logout: () => {
    localStorage.removeItem('jwt_token');
    localStorage.removeItem('user');
  },

  login: (token: string, user: any) => {
    tokenUtils.saveToken(token);
    userUtils.saveUser(user);
  },

  getCurrentUser: () => {
    return userUtils.getUser();
  },
};
