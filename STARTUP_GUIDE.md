# Learnova LMS - Startup Guide

Complete step-by-step instructions to get the Learnova Learning Management System running on your machine.

---

## Prerequisites

Before starting, ensure you have the following installed:

### Required Software
- **Java 21+**: Download from [Oracle JDK](https://www.oracle.com/java/technologies/downloads/) or use OpenJDK
- **Node.js 18+**: Download from [nodejs.org](https://nodejs.org/)
- **Maven 3.8+**: Usually bundled with Java IDEs, or download from [maven.apache.org](https://maven.apache.org/)
- **MongoDB 5.0+**: Download from [mongodb.com](https://www.mongodb.com/try/download/community)

### Verification
Open a terminal and verify installations:

```bash
# Check Java version
java -version
# Expected: Java 21 or higher

# Check Node.js version
node --version
npm --version
# Expected: Node 18+, npm 9+

# Check Maven version
mvn --version
# Expected: Maven 3.8+

# Check MongoDB (if installed locally)
mongod --version
# Expected: MongoDB 5.0+
```

---

## Part 1: MongoDB Setup

### Option A: Local MongoDB (Recommended for Development)

1. **Start MongoDB Server**
   ```bash
   # On Windows (if installed locally)
   mongod
   
   # On macOS/Linux
   brew services start mongodb-community
   # or
   mongod
   ```

2. **Verify MongoDB is Running**
   - Should see message: `waiting for connections on port 27017`
   - Connection string: `mongodb://localhost:27017/learnova`

### Option B: MongoDB Atlas (Cloud - Skip Local MongoDB)

If you prefer cloud hosting:

1. Create account at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)
2. Create a free M0 cluster
3. Get connection string (looks like: `mongodb+srv://user:password@cluster.mongodb.net/learnova`)
4. Update `Backend/src/main/resources/application.properties` with your connection string:
   ```properties
   spring.data.mongodb.uri=mongodb+srv://user:password@cluster.mongodb.net/learnova
   ```

---

## Part 2: Backend Setup

### 1. Navigate to Backend Directory
```bash
cd Backend
```

### 2. Build the Project
```bash
mvn clean install
```
- This downloads dependencies and compiles the code
- First run may take 3-5 minutes
- Expected output: `BUILD SUCCESS`

### 3. Configure Environment Variables (Optional)

Edit `Backend/src/main/resources/application.properties`:

```properties
# MongoDB connection
spring.data.mongodb.uri=mongodb://localhost:27017/learnova
spring.data.mongodb.database=learnova

# JWT Configuration
jwt.secret=your-secret-key-min-32-characters-for-hs512
jwt.expiration=86400000  # 24 hours in milliseconds

# File Upload
file.upload.dir=/uploads
file.max.size=52428800  # 50MB in bytes

# Gemini AI (Optional - for course summaries)
gemini.api.key=your-gemini-api-key
gemini.model=gemini-1.5-flash
```

### 4. Start Backend Server
```bash
mvn spring-boot:run
```

**Expected Output:**
```
Tomcat started on port(s): 8080 (http)
LearnovanApplication started successfully
```

**Backend is now running at:** `http://localhost:8080`

---

## Part 3: Frontend Setup

### 1. Open New Terminal Window
Keep the backend running in the first terminal. Open another terminal.

### 2. Navigate to Frontend Directory
```bash
cd Frontend
```

### 3. Install Dependencies
```bash
npm install
```
- This installs all required packages including Axios and React
- First run may take 2-3 minutes

### 4. Start Development Server
```bash
npm run dev
```

**Expected Output:**
```
✓ built in XXXms

➜  Local:   http://localhost:5173/
➜  press h + enter to show help
```

**Frontend is now running at:** `http://localhost:5173` or `http://localhost:3000`

---

## Part 4: Verify Integration

### 1. Open Browser
Navigate to `http://localhost:5173` (or the URL shown in terminal)

### 2. Test Login
**Demo Account (Works without backend):**
- Email: `demo@example.com`
- Click "Demo Login" button

**Real Account (Requires backend):**
- Email: `teacher@example.com`
- Password: `password123`
- Should see "Teacher Dashboard" after login

### 3. Verify Connection
Open **DevTools** (F12) and:
- Go to **Network** tab
- Try to login
- You should see a POST request to `http://localhost:8080/api/auth/login`
- Response should contain `token` field
- Check **Application** → **Storage** → **Local Storage**: should have `jwt_token` entry

### 4. Check Console
- Go to **Console** tab
- Should see no red errors
- May see "Connected to backend" message (if configured)

---

## Part 5: Test Each Role

After successful login:

### Student Role
```
Email: student@example.com
Password: password123
```
- Navigate to "Student Dashboard"
- Should see enrolled courses (or empty list if no enrollments)

### Teacher Role
```
Email: teacher@example.com
Password: password123
```
- Navigate to "Teacher Dashboard"
- Should see created courses
- Can upload materials and generate AI summaries

### Manager Role
```
Email: manager@example.com
Password: password123
```
- Navigate to "Manager Dashboard"
- Can view analytics and manage users

---

## Troubleshooting

### Backend Issues

**Error: `Connection refused to localhost:27017`**
- Solution: Start MongoDB server first
  ```bash
  mongod  # or mongodb-related command for your OS
  ```

**Error: `Port 8080 already in use`**
- Solution: Kill existing process or use different port
  ```bash
  # Windows
  netstat -ano | findstr :8080
  taskkill /PID <PID> /F
  
  # macOS/Linux
  lsof -i :8080
  kill -9 <PID>
  ```

**Error: `No qualifying bean of type UserRepository`**
- Solution: Rebuild project
  ```bash
  mvn clean install
  ```

### Frontend Issues

**Error: `CORS error or 404 /api/auth/login`**
- Solution: Verify backend is running on port 8080
- Check Network tab shows correct URL

**Error: `npm: command not found`**
- Solution: Install Node.js from [nodejs.org](https://nodejs.org/)

**Error: `Port 5173 already in use`**
- Solution: Kill existing process or specify different port
  ```bash
  npm run dev -- --port 3000
  ```

### Integration Issues

**Login button doesn't work**
1. Check backend is running: `http://localhost:8080/api/auth/health`
   - Should return: `{"status":"Backend is running"}`
2. Check Network tab in DevTools for failed requests
3. Try "Demo Login" button instead

**Token not saving**
1. Check localStorage: Press F12 → Application → Local Storage
2. Should see `jwt_token` entry after login
3. Clear localStorage and try again: 
   ```javascript
   localStorage.clear();
   ```

**User dropdown doesn't show**
1. Ensure you're logged in (not demo mode)
2. Check user data in localStorage
3. Reload page: `Ctrl+R` or `Cmd+R`

---

## System Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                    Browser (Frontend)                     │
│  http://localhost:5173 or http://localhost:3000          │
│  ┌──────────────────────────────────────────────────┐   │
│  │ React Components (Login, Dashboards, etc.)       │   │
│  │ Axios HTTP Client                                │   │
│  │ localStorage (JWT Token, User Data)              │   │
│  └──────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
                          │
                    HTTP/CORS
                          │
┌─────────────────────────────────────────────────────────┐
│              Backend API Server                          │
│      http://localhost:8080/api                           │
│  ┌──────────────────────────────────────────────────┐   │
│  │ Spring Boot 3.2.0 (Java 21)                      │   │
│  │ JWT Authentication                               │   │
│  │ REST Endpoints (Auth, Course, Teacher, User)     │   │
│  │ ┌──────────────────────────────────────────────┐ │   │
│  │ │ Business Logic & Validation (Services)       │ │   │
│  │ │ Database Access (Repositories)                │ │   │
│  │ │ ┌──────────────────────────────────────────┐ │ │   │
│  │ │ │ Data Models (User, Course, Enrollment)  │ │ │   │
│  │ │ └──────────────────────────────────────────┘ │ │   │
│  │ └──────────────────────────────────────────────┘ │   │
│  └──────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
                          │
                          │
┌─────────────────────────────────────────────────────────┐
│              MongoDB Database                           │
│      mongodb://localhost:27017/learnova                 │
│  ┌──────────────────────────────────────────────────┐   │
│  │ Collections:                                      │   │
│  │ • users                                           │   │
│  │ • courses (with embedded materials)               │   │
│  │ • enrollments                                     │   │
│  └──────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

---

## API Endpoints Quick Reference

### Authentication
- **POST** `/api/auth/login` - Login with email/password
- **POST** `/api/auth/register` - Register new account
- **GET** `/api/auth/health` - Check backend status

### Courses (Teacher)
- **POST** `/api/teacher/courses` - Create course
- **GET** `/api/teacher/courses` - Get teacher's courses
- **POST** `/api/teacher/courses/{id}/materials` - Upload course material
- **GET** `/api/teacher/courses/{id}/materials` - Get course materials

### Courses (Student)
- **GET** `/api/courses/{id}` - Get course details
- **POST** `/api/courses/{id}/enroll` - Enroll in course
- **GET** `/api/courses/student/enrolled` - Get enrolled courses
- **PUT** `/api/courses/{id}/progress` - Update course progress

---

## Next Steps

1. **Explore the Application**
   - Log in with different roles (student, teacher, manager)
   - Navigate to different dashboards

2. **Review Documentation**
   - [Backend API Reference](Backend/README.md)
   - [Frontend Integration Guide](Frontend/INTEGRATION_GUIDE.md)
   - [Testing Guide](Frontend/TESTING_GUIDE.md)

3. **Create Test Data**
   - Use [API Testing Guide](Backend/API_TESTING_GUIDE.md) to create courses
   - Enroll students in courses
   - Upload materials

4. **Customize Configuration**
   - Update JWT secret in `application.properties`
   - Configure file upload directory
   - Set Gemini API key for AI features

---

## Quick Commands Reference

```bash
# Terminal 1 - Backend
cd Backend
mvn clean install        # First time only
mvn spring-boot:run      # Start backend

# Terminal 2 - Frontend
cd Frontend
npm install              # First time only
npm run dev              # Start frontend

# Terminal 3 - MongoDB (if local)
mongod                   # Start MongoDB

# Useful URLs
Frontend:    http://localhost:5173
Backend:     http://localhost:8080
API Health:  http://localhost:8080/api/auth/health
MongoDB:     mongodb://localhost:27017/learnova
```

---

## Support & Troubleshooting

For detailed troubleshooting and advanced configuration:
- See [Backend BUILD_AND_RUN.md](Backend/BUILD_AND_RUN.md)
- See [Frontend INTEGRATION_GUIDE.md](Frontend/INTEGRATION_GUIDE.md)
- See [API_TESTING_GUIDE.md](Backend/API_TESTING_GUIDE.md)

---

**Last Updated:** March 28, 2026  
**Project:** Learnova Learning Management System  
**Version:** 1.0.0
