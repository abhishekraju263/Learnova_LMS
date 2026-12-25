# Learnova Backend - Java Spring Boot

A production-grade REST API backend for the Learnova Learning Management System built with Spring Boot 3.x, Spring Security, JWT authentication, and MongoDB.

## Features

✅ **User Authentication & Authorization**
- JWT-based authentication
- Role-based access control (SUPER_ADMIN, MANAGER, TEACHER, STUDENT)
- Secure password hashing with BCrypt

✅ **Course Management**
- Create and manage courses
- Enroll students in courses
- Track course progress and completion

✅ **File Upload & Storage**
- Teachers can upload course materials
- Secure file handling with validation
- Support for multiple file types (PDF, DOC, PPTX, etc.)

✅ **AI Integration**
- Gemini API integration for content summarization
- Automatic summary generation for uploaded materials
- Configurable AI service

## Project Structure

```
Backend/
├── src/main/java/com/learnova/
│   ├── config/           # Spring Security & JWT configuration
│   ├── controller/       # REST API endpoints
│   ├── service/          # Business logic
│   ├── repository/       # MongoDB repositories
│   ├── model/            # Entity models
│   ├── dto/              # Request/Response DTOs
│   └── util/             # JWT utilities
├── src/main/resources/
│   ├── application.properties
│   └── uploads/          # File storage directory
├── pom.xml              # Maven dependencies
└── README.md
```

## Prerequisites

- Java 21+
- Maven 3.8+
- MongoDB 5.0+
- Gemini API Key (for AI features)

## Setup & Installation

### 1. Clone the Repository
```bash
cd Backend
```

### 2. Configure MongoDB
Update `application.properties`:
```properties
spring.data.mongodb.uri=mongodb://localhost:27017/learnova
```

**Start MongoDB locally:**
```bash
mongod --dbpath=path/to/db
```

Or use Docker:
```bash
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

### 3. Configure Gemini API (Optional)
Get your API key from [Google AI Studio](https://makersuite.google.com/app/apikey)

Set environment variable:
```bash
# Windows
set GEMINI_API_KEY=your_api_key_here

# Linux/Mac
export GEMINI_API_KEY=your_api_key_here
```

Or add to `application.properties`:
```properties
gemini.api.key=your_api_key_here
```

### 4. Build & Run

**Using Maven:**
```bash
mvn clean install
mvn spring-boot:run
```

**Using IDE:**
- Open project in IntelliJ IDEA or VS Code
- Run `LearnovanApplication.main()`

The backend will start at `http://localhost:8080/api`

## API Endpoints

### Authentication
- **POST** `/auth/register` - Register new user
- **POST** `/auth/login` - Login and get JWT token
- **GET** `/auth/health` - Health check

### Teacher Endpoints
- **POST** `/teacher/courses` - Create a new course
- **GET** `/teacher/courses` - Get teacher's courses
- **POST** `/teacher/upload` - Upload course material
- **GET** `/teacher/courses/{courseId}/materials` - Get course materials

### Course Endpoints
- **GET** `/courses/{courseId}` - Get course details
- **GET** `/courses/institution/{institutionId}` - Get institution courses
- **POST** `/courses/{courseId}/enroll` - Enroll in a course
- **GET** `/courses/student/enrolled` - Get student's enrollments
- **PUT** `/courses/{enrollmentId}/progress` - Update progress

## API Examples

### Register User
```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "teacher@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "password": "secure123",
    "role": "TEACHER",
    "institutionId": "inst123"
  }'
```

### Login
```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "teacher@example.com",
    "password": "secure123"
  }'
```

### Create Course
```bash
curl -X POST http://localhost:8080/api/teacher/courses \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Advanced Java Programming",
    "description": "Learn advanced Java concepts",
    "courseCode": "CS301",
    "credits": 4,
    "maxStudents": 50,
    "active": true
  }'
```

### Upload Course Material
```bash
curl -X POST http://localhost:8080/api/teacher/upload \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "file=@path/to/course_material.pdf" \
  -F "courseId=COURSE_ID" \
  -F "generateSummary=true"
```

## Database Schema

### Users Collection
- `id` - Unique identifier
- `email` - User email (unique)
- `firstName`, `lastName` - User names
- `password` - Encrypted password
- `role` - User role (SUPER_ADMIN, MANAGER, TEACHER, STUDENT)
- `active` - Account status
- `institutionId` - Related institution
- `createdAt`, `updatedAt` - Timestamps

### Courses Collection
- `id` - Unique identifier
- `name`, `description` - Course details
- `courseCode` - Unique course code
- `teacherId` - Teacher's ID
- `institutionId` - Institution's ID
- `enrolledStudentIds` - List of enrolled student IDs
- `materials` - Embedded course materials with summaries
- `active` - Course status

### Enrollments Collection
- `id` - Unique identifier
- `studentId` - Student's ID
- `courseId` - Course's ID
- `status` - ACTIVE, COMPLETED, DROPPED, SUSPENDED
- `progress` - Progress percentage (0-100)
- `grade` - Final grade
- `enrolledAt`, `completedAt` - Timestamps

## Configuration

Edit `application.properties` to customize:
- **Port**: Change `server.port`
- **MongoDB URI**: Change `spring.data.mongodb.uri`
- **JWT expiration**: Change `jwt.expiration` (in milliseconds)
- **File upload limit**: Change `file.upload.max-size` (in bytes)
- **Gemini API**: Set `gemini.api.key`

## Security & Best Practices

⚠️ **Production Checklist:**
- Change `jwt.secret` to a strong random string
- Enable HTTPS in production
- Use environment variables for sensitive data
- Implement rate limiting on authentication endpoints
- Add input validation and sanitization
- Use MongoDB authentication in production
- Implement logging and monitoring

## Testing

Run tests with Maven:
```bash
mvn test
```

## Troubleshooting

**MongoDB Connection Error:**
- Ensure MongoDB is running on localhost:27017
- Check database URI in application.properties

**JWT Token Expired:**
- Adjust `jwt.expiration` value
- Request a new token via login

**File Upload Fails:**
- Check file size (max 50MB by default)
- Verify upload directory permissions
- Ensure file type is allowed

## Future Enhancements

- [ ] Assignment submission system
- [ ] Grading and feedback system
- [ ] Discussion forums
- [ ] Real-time notifications
- [ ] Advanced analytics dashboard
- [ ] Video streaming support
- [ ] Mobile app integration

## License

MIT License - see LICENSE file for details

## Support

For issues or questions, create an issue in the repository or contact the development team.
