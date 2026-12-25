# Backend Build & Run Guide

## Quick Start

### Prerequisites
- Java 21+
- Maven 3.8+
- MongoDB 5.0+

### Build
```bash
cd Backend
mvn clean install
```

### Run
```bash
mvn spring-boot:run
```

Server starts at: **http://localhost:8080/api**

## Docker Setup (MongoDB)

```bash
docker run -d -p 27017:27017 --name learnova-mongo mongo:latest
```

## Test the API

```bash
# Health check
curl http://localhost:8080/api/auth/health

# Register
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","firstName":"Test","lastName":"User","password":"test123","role":"TEACHER","institutionId":"inst1"}'

# Login
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test123"}'
```

## Configuration

Edit `src/main/resources/application.properties`:
- `server.port=8080` - Change port
- `spring.data.mongodb.uri` - MongoDB connection
- `jwt.expiration=86400000` - Token expiration (24 hours)
- `gemini.api.key` - Gemini API key for AI features

## IDE Setup

### IntelliJ IDEA
1. File → Open → select Backend folder
2. File → Project Structure → JDK 21
3. Run → Run 'LearnovanApplication'

### VS Code
1. Install "Extension Pack for Java"
2. Open Backend folder
3. Run → Start Debugging

## Deployment

### Package as JAR
```bash
mvn clean package
java -jar target/learnova-backend-1.0.0.jar
```

### Docker Build
```bash
docker build -t learnova-backend .
docker run -p 8080:8080 learnova-backend
```

## Common Issues

**Port already in use:**
```bash
# Change port in application.properties
server.port=8081
```

**MongoDB connection refused:**
```bash
# Start MongoDB
mongod --dbpath=path/to/db
```

**JWT token invalid:**
- Check `jwt.secret` in application.properties
- Ensure token is passed as: `Authorization: Bearer <token>`

## Next Steps

1. Connect React frontend to this backend API
2. Set up MongoDB indexes for production
3. Configure Gemini API for AI summaries
4. Implement assignment submission system (Week 4)
