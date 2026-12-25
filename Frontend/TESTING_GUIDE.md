# Frontend-Backend Integration - Testing Guide

## Quick Start (5 Minutes)

### Terminal 1: Start Backend
```bash
cd Backend
mvn spring-boot:run
```

Wait for: `Started LearnovanApplication in... seconds`

### Terminal 2: Start Frontend
```bash
cd Frontend
npm install  # First time only
npm run dev
```

Open: `http://localhost:3000`

---

## Test Cases

### Test 1: Login with Demo Button
```
1. Open http://localhost:3000
2. Click "Teacher" button
3. Expected: Dashboard loads with "Teacher Dashboard"
4. Check TopNav: Shows user name
```

### Test 2: Login with Real Credentials (Backend User)
First, create a user in backend:
```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser@example.com",
    "firstName": "Test",
    "lastName": "User",
    "password": "test123",
    "role": "TEACHER",
    "institutionId": "inst1"
  }'
```

Then login in frontend:
```
1. Open http://localhost:3000
2. Enter email: testuser@example.com
3. Enter password: test123
4. Click "Log In"
5. Expected: Dashboard loads
```

### Test 3: Logout
```
1. Click avatar in TopNav
2. Click "Logout"
3. Expected: Redirected to Login page
4. localStorage cleared
5. Refresh page: Still shows Login
```

### Test 4: Session Persistence
```
1. Login successfully
2. Find and copy JWT token from browser localStorage:
   - Open DevTools (F12)
   - Application → Local Storage → http://localhost:3000
   - Copy jwt_token value
3. Refresh page (Cmd/Ctrl + R)
4. Expected: Still logged in (no redirect to login)
5. User name still visible in TopNav
```

### Test 5: Switch Roles
```
1. Login as "Student"
2. Check StudentDashboard loads
3. Check TopNav user name
4. Logout
5. Login as "Teacher"
6. Check TeacherDashboard loads
7. Check TopNav user name changed
```

### Test 6: Token Expiration
```
1. Login successfully
2. Open DevTools Console
3. Manually delete jwt_token from localStorage
4. Try to navigate or refresh page
5. Expected: Redirected to Login page
```

### Test 7: Backend Health Check
```bash
curl http://localhost:8080/api/auth/health
# Response: "Backend is running"
```

---

## Browser Console Logging

### Check for Errors
```
1. Open DevTools (F12)
2. Go to Console tab
3. Should have no red errors
4. Check: "Axios request interceptor fired"
```

### View Network Requests
```
1. Open DevTools (F12)
2. Go to Network tab
3. Login
4. See POST request to:
   /api/auth/login
5. Response: JWT token
6. Headers: Authorization: Bearer {token}
```

### Check localStorage
```
1. Open DevTools (F12)
2. Application → Local Storage
3. http://localhost:3000 should have:
   - jwt_token: eyJhbGciOiJIUzUxMiJ9...
   - user: {"email":"...","role":"teacher",...}
```

---

## Expected Outputs

### Frontend Console
```javascript
// When app loads
// If logged in: No errors, user data in localStorage

// Login attempt
POST http://localhost:8080/api/auth/login 200 OK
Response: {
  token: "eyJhbGciOiJIUzUxMiJ9...",
  email: "user@example.com",
  role: "TEACHER",
  firstName: "First",
  lastName: "Last"
}

// API request with token
Authorization: Bearer eyJhbGciOiJIUzUxMiJ9...
```

### Backend Console
```
Started LearnovanApplication in 6.234 seconds
// On login request:
GET /api/auth/login :: 200 OK
User authenticated: user@example.com
JWT token generated for: user@example.com
```

---

## Debugging Tips

### Login not working?
1. Check backend is running: `curl http://localhost:8080/api/auth/health`
2. Check credentials exist in MongoDB
3. Look at Network tab for response error
4. Check console for JavaScript errors

### CORS error?
```
Error: Access to XMLHttpRequest blocked by CORS policy
```
- Backend CORS is enabled by default
- If still failing, check that backend URL is correct in `api.ts`

### Token not sent to backend?
1. Check DevTools Network tab
2. Look at Request Headers
3. Should have: `Authorization: Bearer {token}`
4. If missing, check interceptor in `api.ts`

### Continuously redirecting to login?
1. Token might be expired
2. Or JWT secret doesn't match between frontend & backend
3. Check backend `jwt.secret` in `application.properties`

---

## Test Scenarios

### Scenario 1: New User Flow
```
1. Try to login (user doesn't exist)
2. See error message: "User not found"
3. Register new user via curl (see Test 2)
4. Login again - should work
```

### Scenario 2: Wrong Password
```
1. Login with correct email, wrong password
2. See error: "Invalid credentials"
3. Try again with correct password
4. Should work
```

### Scenario 3: Multiple Tabs
```
1. Open http://localhost:3000 in Tab 1
2. Login as "Teacher"
3. Open http://localhost:3000 in Tab 2
4. Both tabs should show logged-in state (same token)
5. Logout in Tab 1
6. Refresh Tab 2
7. Should redirect to Login (token cleared)
```

### Scenario 4: API Error Handling
```
1. Stop backend (Ctrl+C)
2. Try to make any request
3. See network error in console
4. Start backend again
5. Requests should work
```

---

## Automated Testing (Optional)

### Install Test Dependencies
```bash
npm install --save-dev vitest @testing-library/react @testing-library/jest-dom
```

### Test API Client
```typescript
// __tests__/api.test.ts
import { authAPI } from '../src/services/api';

describe('API Client', () => {
  it('should login with valid credentials', async () => {
    const response = await authAPI.login(
      'test@example.com',
      'test123'
    );
    expect(response.data.token).toBeDefined();
  });
});
```

### Run Tests
```bash
npm run test
```

---

## Performance Testing

### Check Load Time
```javascript
// In browser console
performance.measure('app-load');
performance.getEntriesByType('measure')[0].duration
// Should be < 3 seconds
```

### Check API Response Time
```javascript
// In browser Network tab
// Check "Time" column for each request
// Should be < 200ms for each API call
```

---

## Checklist Before Production

- [ ] Backend running on correct port (8080)
- [ ] Frontend running on correct port (3000)
- [ ] Login works with valid credentials
- [ ] Logout clears session
- [ ] Token sent with all requests
- [ ] 401 errors redirect to login
- [ ] No console errors
- [ ] Session persists on refresh
- [ ] Multiple tabs synchronized
- [ ] Error messages display correctly
- [ ] Loading states show during requests
- [ ] Demo mode works without backend

---

## Common Issues & Solutions

| Issue | Solution |
|-------|----------|
| Cannot connect to backend | Ensure `mvn spring-boot:run` is running |
| CORS error | Backend CORS is enabled by default (@CrossOrigin) |
| Token not persisting | Check localStorage not disabled in browser |
| Login button doesn't work | Check email/password entered correctly |
| API returns 401 | Token expired - login again |
| Demo buttons don't work | Check backend users exist or fallback to local mode |
| Logout doesn't work | Check onLogout prop passed to components |
| Page refreshes keep login | Excellent! Session persistence working |

---

## Support

For issues, check:
1. Browser DevTools Console (F12)
2. Backend logs in terminal
3. Network requests in DevTools Network tab
4. localStorage in DevTools Application tab

---

**Integration testing complete!** 🎉
