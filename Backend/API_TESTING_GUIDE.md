# Learnova Backend - Complete API & Testing Guide

## Table of Contents
1. [Project Status](#project-status)
2. [API Endpoints](#api-endpoints)
3. [Request & Response Examples](#request--response-examples)
4. [Testing Workflow](#testing-workflow)
5. [Integration with Frontend](#integration-with-frontend)
6. [Troubleshooting](#troubleshooting)

---

## Project Status

### ✅ Completed Features (Week 1-3)

| Feature | Status | Files |
|---------|--------|-------|
| User Authentication | ✅ 100% | AuthService, AuthController, JwtTokenProvider |
| JWT Security | ✅ 100% | JwtAuthenticationFilter, SecurityConfig |
| Course Management | ✅ 100% | CourseService, CourseController, Course Entity |
| Student Enrollment | ✅ 100% | EnrollmentService, Enrollment Entity |
| File Upload | ✅ 100% | FileStorageService, TeacherController |
| Gemini AI Integration | ✅ 100% | AiService |

### Server Details
- **Port**: 8080
- **Base URL**: `http://localhost:8080/api`
- **Database**: MongoDB (local or docker)
- **Auth Method**: JWT Bearer Token

---

## API Endpoints

### Authentication APIs

#### 1. Register User
```
POST /auth/register
Content-Type: application/json
Authorization: None (Public)
```

#### 2. Login User
```
POST /auth/login
Content-Type: application/json
Authorization: None (Public)
```

#### 3. Health Check
```
GET /auth/health
Authorization: None (Public)
```

### Teacher APIs

#### 4. Create Course
```
POST /teacher/courses
Content-Type: application/json
Authorization: Bearer {JWT_TOKEN}
Required Role: TEACHER
```

#### 5. Get My Courses
```
GET /teacher/courses
Authorization: Bearer {JWT_TOKEN}
Required Role: TEACHER
```

#### 6. Upload Course Material
```
POST /teacher/upload
Content-Type: multipart/form-data
Authorization: Bearer {JWT_TOKEN}
Required Role: TEACHER
```

#### 7. Get Course Materials
```
GET /teacher/courses/{courseId}/materials
Authorization: Bearer {JWT_TOKEN}
Required Role: TEACHER
```

### Course APIs

#### 8. Get Course Details
```
GET /courses/{courseId}
Authorization: Bearer {JWT_TOKEN}
```

#### 9. Get Institution Courses
```
GET /courses/institution/{institutionId}
Authorization: Bearer {JWT_TOKEN}
```

#### 10. Enroll in Course
```
POST /courses/{courseId}/enroll
Authorization: Bearer {JWT_TOKEN}
Required Role: STUDENT
```

#### 11. Get Student Enrollments
```
GET /courses/student/enrolled
Authorization: Bearer {JWT_TOKEN}
Required Role: STUDENT
```

#### 12. Update Progress
```
PUT /courses/{enrollmentId}/progress
Authorization: Bearer {JWT_TOKEN}
Required Role: STUDENT
```

---

## Request & Response Examples

### 1. Health Check
**Request:**
```bash
curl -X GET http://localhost:8080/api/auth/health
```

**Response (200 OK):**
```json
"Backend is running"
```

---

### 2. Register User

**Request:**
```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john.teacher@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "password": "SecurePass123!",
    "role": "TEACHER",
    "institutionId": "inst-001"
  }'
```

**Response (201 Created):**
```json
{
  "message": "User registered successfully",
  "email": "john.teacher@example.com",
  "role": "TEACHER"
}
```

**Error Response (400 Bad Request):**
```json
{
  "message": "Email already registered",
  "email": null,
  "role": null
}
```

---

### 3. Login User

**Request:**
```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john.teacher@example.com",
    "password": "SecurePass123!"
  }'
```

**Response (200 OK):**
```json
{
  "token": "eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiJqb2huLnRlYWNoZXJAZXhhbXBsZS5jb20iLCJpYXQiOjE3MTExNjA0NjAsImV4cCI6MTcxMTI0Njg2MH0.abcd1234...",
  "type": "Bearer",
  "email": "john.teacher@example.com",
  "role": "TEACHER",
  "firstName": "John",
  "lastName": "Doe"
}
```

**Parse the response:**
```javascript
// Frontend: Save token to localStorage
localStorage.setItem('jwt_token', response.data.token);
localStorage.setItem('user_role', response.data.role);
```

---

### 4. Create Course (Teacher)

**Request:**
```bash
TOKEN="eyJhbGciOiJIUzUxMiJ9..." # From login response

curl -X POST http://localhost:8080/api/teacher/courses \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Advanced Java Programming",
    "description": "Learn Java design patterns, streams, and concurrency",
    "courseCode": "CS-301",
    "credits": 4,
    "maxStudents": 50,
    "active": true
  }'
```

**Response (201 Created):**
```json
{
  "id": "507f1f77bcf86cd799439011",
  "name": "Advanced Java Programming",
  "description": "Learn Java design patterns, streams, and concurrency",
  "courseCode": "CS-301",
  "teacherId": "507f1f77bcf86cd799439010",
  "institutionId": "inst-001",
  "enrolledStudentIds": [],
  "materials": [],
  "credits": 4,
  "maxStudents": 50,
  "active": true,
  "createdAt": "2024-03-28T10:30:00",
  "updatedAt": "2024-03-28T10:30:00"
}
```

---

### 5. Get Teacher's Courses

**Request:**
```bash
curl -X GET http://localhost:8080/api/teacher/courses \
  -H "Authorization: Bearer $TOKEN"
```

**Response (200 OK):**
```json
[
  {
    "id": "507f1f77bcf86cd799439011",
    "name": "Advanced Java Programming",
    "courseCode": "CS-301",
    "teacherId": "507f1f77bcf86cd799439010",
    "enrolledStudentIds": ["student1", "student2"],
    "active": true
  }
]
```

---

### 6. Upload Course Material

**Request:**
```bash
TOKEN="eyJhbGciOiJIUzUxMiJ9..."
COURSE_ID="507f1f77bcf86cd799439011"

curl -X POST http://localhost:8080/api/teacher/upload \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@lecture-notes.pdf" \
  -F "courseId=$COURSE_ID" \
  -F "generateSummary=true"
```

**Response (201 Created):**
```json
{
  "message": "File uploaded successfully",
  "fileName": "lecture-notes.pdf",
  "filePath": "uploads/507f1f77bcf86cd799439011/550e8400-e29b.pdf",
  "courseId": "507f1f77bcf86cd799439011",
  "success": true
}
```

---

### 7. Get Course Materials

**Request:**
```bash
COURSE_ID="507f1f77bcf86cd799439011"

curl -X GET http://localhost:8080/api/teacher/courses/$COURSE_ID/materials \
  -H "Authorization: Bearer $TOKEN"
```

**Response (200 OK):**
```json
[
  {
    "id": "mat-001",
    "title": "lecture-notes.pdf",
    "filePath": "uploads/507f1f77bcf86cd799439011/550e8400-e29b.pdf",
    "aiSummary": "This PDF contains comprehensive lecture notes on...",
    "uploadedAt": "2024-03-28T10:35:00"
  },
  {
    "id": "mat-002",
    "title": "assignment1.pdf",
    "filePath": "uploads/507f1f77bcf86cd799439011/660f9400-f39c.pdf",
    "aiSummary": "Assignment covering chapters 1-3...",
    "uploadedAt": "2024-03-28T10:40:00"
  }
]
```

---

### 8. Enroll Student in Course

**Request:**
```bash
TOKEN="eyJhbGciOiJIUzUxMiJ9..." # Student's token
COURSE_ID="507f1f77bcf86cd799439011"

curl -X POST http://localhost:8080/api/courses/$COURSE_ID/enroll \
  -H "Authorization: Bearer $TOKEN"
```

**Response (200 OK):**
```json
"Successfully enrolled in course"
```

**Error Response (400 Bad Request):**
```json
"Course is full"
```
or
```json
"Student already enrolled in this course"
```

---

### 9. Get Student Enrollments

**Request:**
```bash
curl -X GET http://localhost:8080/api/courses/student/enrolled \
  -H "Authorization: Bearer $TOKEN"
```

**Response (200 OK):**
```json
[
  {
    "id": "enroll-001",
    "studentId": "507f1f77bcf86cd799439012",
    "courseId": "507f1f77bcf86cd799439011",
    "institutionId": "inst-001",
    "status": "ACTIVE",
    "progress": 25.0,
    "grade": null,
    "enrolledAt": "2024-03-28T11:00:00",
    "completedAt": null,
    "lastAccessedAt": "2024-03-28T12:30:00"
  }
]
```

---

### 10. Update Course Progress

**Request:**
```bash
ENROLLMENT_ID="enroll-001"

curl -X PUT "http://localhost:8080/api/courses/$ENROLLMENT_ID/progress?progress=75" \
  -H "Authorization: Bearer $TOKEN"
```

**Response (200 OK):**
```json
"Progress updated successfully"
```

---

## Testing Workflow

### Step 1: Start Backend
```bash
cd Backend
mvn spring-boot:run
```

**Expected Output:**
```
Started LearnovanApplication in 6.234 seconds
```

### Step 2: Register Users

**Create a Teacher:**
```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "teacher@university.edu",
    "firstName": "Alice",
    "lastName": "Smith",
    "password": "TeacherPass123",
    "role": "TEACHER",
    "institutionId": "univ-001"
  }'
```

**Create a Student:**
```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "student@university.edu",
    "firstName": "Bob",
    "lastName": "Johnson",
    "password": "StudentPass123",
    "role": "STUDENT",
    "institutionId": "univ-001"
  }'
```

### Step 3: Login and Get Tokens

**Teacher Login:**
```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "teacher@university.edu",
    "password": "TeacherPass123"
  }' | jq -r '.token'
# Save as: TEACHER_TOKEN
```

**Student Login:**
```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "student@university.edu",
    "password": "StudentPass123"
  }' | jq -r '.token'
# Save as: STUDENT_TOKEN
```

### Step 4: Create Course

```bash
curl -X POST http://localhost:8080/api/teacher/courses \
  -H "Authorization: Bearer $TEACHER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Data Structures",
    "description": "Master fundamental data structures",
    "courseCode": "CS-200",
    "credits": 3,
    "maxStudents": 30,
    "active": true
  }' | jq -r '.id'
# Save as: COURSE_ID
```

### Step 5: Upload Material

```bash
echo "Chapter 1: Introduction to Data Structures" > lecture.txt

curl -X POST http://localhost:8080/api/teacher/upload \
  -H "Authorization: Bearer $TEACHER_TOKEN" \
  -F "file=@lecture.txt" \
  -F "courseId=$COURSE_ID" \
  -F "generateSummary=true"
```

### Step 6: Student Enrolls

```bash
curl -X POST http://localhost:8080/api/courses/$COURSE_ID/enroll \
  -H "Authorization: Bearer $STUDENT_TOKEN"
```

### Step 7: Verify Enrollment

```bash
curl -X GET http://localhost:8080/api/courses/student/enrolled \
  -H "Authorization: Bearer $STUDENT_TOKEN"
```

---

## Integration with Frontend

### React Setup
```javascript
// api/client.ts
import axios from 'axios';

const API_BASE = 'http://localhost:8080/api';

const apiClient = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to all requests
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('jwt_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default apiClient;
```

### Login Component
```typescript
// components/Login.tsx
import apiClient from '../api/client';

const handleLogin = async (email: string, password: string) => {
  try {
    const response = await apiClient.post('/auth/login', { email, password });
    localStorage.setItem('jwt_token', response.data.token);
    localStorage.setItem('user_role', response.data.role);
    // Redirect to dashboard
  } catch (error) {
    console.error('Login failed:', error);
  }
};
```

### Course Upload Component
```typescript
const handleUploadFile = async (file: File, courseId: string) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('courseId', courseId);
  formData.append('generateSummary', 'true');

  try {
    const response = await apiClient.post('/teacher/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    console.log('File uploaded:', response.data);
  } catch (error) {
    console.error('Upload failed:', error);
  }
};
```

---

## Troubleshooting

### Issue: Connection Refused
```
curl: (7) Failed to connect to localhost port 8080: Connection refused
```

**Solution:**
1. Ensure MongoDB is running
2. Run backend: `mvn spring-boot:run`
3. Wait for startup message

### Issue: Invalid JWT Token
```json
{
  "error": "Unauthorized",
  "message": "Could not set user authentication"
}
```

**Solution:**
- Ensure token is in "Bearer {token}" format
- Check token hasn't expired: `jwt.expiration=86400000` (24 hours)
- Regenerate token via login

### Issue: File Too Large
```json
{
  "success": false,
  "message": "File size exceeds maximum limit"
}
```

**Solution:**
- Max file size: 50MB (configurable)
- Reduce `file.upload.max-size` in application.properties

### Issue: MongoDB Connection Error
```
com.mongodb.MongoSocketOpenException: Exception opening socket
```

**Solution:**
```bash
# Start MongoDB
docker run -d -p 27017:27017 --name mongodb mongo:latest

# Or locally on Windows
mongod --dbpath="C:\\data\\db"
```

### Issue: Email Already Registered
```json
{
  "message": "Email already registered"
}
```

**Solution:**
- Use unique email or delete user from MongoDB
- Or reset MongoDB: `docker rm mongodb && docker run -d -p 27017:27017 mongo`

### Issue: CORS Error in Frontend
```
Access to XMLHttpRequest blocked by CORS policy
```

**Current Status**: CORS is enabled for all origins (`@CrossOrigin(origins = "*")`)

**For Production**: Restrict to specific frontend URL:
```java
@CrossOrigin(origins = "https://yourdomain.com")
```

---

## Performance Tips

1. **Pagination** (Future): Add pagination to course listing
2. **Caching**: Cache course materials with Spring Cache
3. **Async Processing**: Use @Async for AI summarization
4. **Database Indexes**: Already set on frequently queried fields
5. **Connection Pooling**: Configured in MongoDB driver

---

## Security Checklist

- ✅ HTTPS (configure in production)
- ✅ JWT expiration (24 hours)
- ✅ BCrypt password hashing
- ✅ Role-based access control
- ✅ Input validation
- ✅ SQL injection protection (MongoDB)
- ⚠️ TODO: Rate limiting
- ⚠️ TODO: CAPTCHA on registration

---

**Backend is ready for production deployment and frontend integration!** 🚀
