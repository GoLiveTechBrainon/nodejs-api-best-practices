# Node.js Express API Best Practices Learning Project

This comprehensive project demonstrates essential Node.js and Express.js best practices for building production-ready APIs. It covers security, testing, documentation, error handling, authentication, validation, logging, and much more.

## 🎯 Learning Objectives

By working through this project, you'll learn:

### 🔐 Security Best Practices
- **Password Security**: Bcrypt hashing with proper salt rounds
- **Authentication**: JWT tokens with refresh token rotation
- **Authorization**: Role-based access control (RBAC)
- **Rate Limiting**: Protection against brute force attacks
- **Security Headers**: Helmet.js for security headers
- **Account Lockout**: Protection against credential stuffing

### 🏗️ Architecture & Organization
- **Project Structure**: Clean, scalable folder organization
- **Configuration Management**: Environment-based configurations
- **Database Patterns**: Mongoose schemas with proper indexing
- **Middleware Chain**: Custom middleware for various concerns
- **Error Handling**: Centralized error handling strategies

### 📊 Data Management
- **Database Design**: MongoDB with Mongoose ODM
- **Data Validation**: Schema-level and application-level validation
- **Indexing**: Performance optimization with proper indexes
- **Migrations**: Database migration strategies

### 🔍 Monitoring & Observability
- **Logging**: Structured logging with Winston
- **Request Tracking**: Correlation IDs for request tracing
- **Health Checks**: Application and database health monitoring
- **Performance Monitoring**: Response time tracking

### 🧪 Testing Strategies
- **Unit Testing**: Jest for isolated component testing
- **Integration Testing**: Testing API endpoints
- **Test Coverage**: Coverage reports and thresholds
- **Mocking**: Database and external service mocking

### 📚 Documentation
- **API Documentation**: Swagger/OpenAPI specifications
- **Code Documentation**: JSDoc comments and examples
- **README**: Comprehensive project documentation

## 🚀 Quick Start

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or cloud instance)
- npm or yarn

### Installation

1. **Clone and setup the project:**
```bash
git clone <your-repo-url>
cd nodejs-api-best-practices
npm install
```

2. **Configure environment variables:**
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. **Start MongoDB** (if running locally):
```bash
# macOS with Homebrew
brew services start mongodb-community

# Ubuntu/Debian
sudo systemctl start mongod

# Windows
net start MongoDB
```

4. **Run the application:**
```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

5. **Run tests:**
```bash
# Run all tests with coverage
npm test

# Run tests in watch mode
npm run test:watch

# Run linting
npm run lint
```

## 📁 Project Structure

```
nodejs-api-best-practices/
├── src/
│   ├── config/           # Configuration files
│   │   ├── index.js      # Main configuration
│   │   └── database.js   # Database connection
│   ├── controllers/      # Route controllers
│   ├── middleware/       # Custom middleware
│   ├── models/          # Database models
│   │   └── User.js      # User model with security features
│   ├── routes/          # API routes
│   ├── services/        # Business logic layer
│   ├── utils/           # Utility functions
│   │   └── logger.js    # Winston logger configuration
│   ├── validators/      # Input validation schemas
│   └── server.js        # Application entry point
├── tests/
│   ├── unit/           # Unit tests
│   ├── integration/    # Integration tests
│   └── e2e/           # End-to-end tests
├── docs/              # Documentation
├── logs/              # Log files
└── coverage/          # Test coverage reports
```

## 🔧 Key Features & Best Practices

### 1. Security Implementation

**Password Security:**
- Bcrypt with configurable salt rounds
- Password strength validation
- Password history (prevent reuse)

**Authentication & Authorization:**
- JWT access tokens (short-lived)
- Refresh tokens (longer-lived, rotated)
- Role-based permissions
- Account lockout after failed attempts

**API Security:**
- Rate limiting per IP/user
- Security headers with Helmet
- CORS configuration
- Input sanitization

### 2. Database Best Practices

**Schema Design:**
```javascript
// Example from User model
const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    match: [/^\\w+([.-]?\\w+)*@\\w+([.-]?\\w+)*(\\.\\w{2,3})+$/, 'Invalid email']
  },
  // ... more fields
}, {
  timestamps: true,
  toJSON: { virtuals: true }
});

// Performance indexes
userSchema.index({ email: 1 });
userSchema.index({ username: 1 });
```

**Connection Management:**
- Connection pooling
- Automatic reconnection
- Graceful shutdown
- Health checks

### 3. Error Handling Strategy

**Centralized Error Handling:**
```javascript
// Global error middleware
app.use((err, req, res, next) => {
  logger.error('Application Error:', {
    error: err.message,
    stack: err.stack,
    requestId: req.requestId
  });
  
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Internal server error'
  });
});
```

**Custom Error Classes:**
- Validation errors
- Authentication errors
- Database errors
- Business logic errors

### 4. Logging & Monitoring

**Structured Logging:**
```javascript
logger.info('User login attempt', {
  userId: user.id,
  ip: req.ip,
  userAgent: req.headers['user-agent'],
  requestId: req.requestId
});
```

**Log Levels:**
- `error`: Error conditions
- `warn`: Warning conditions
- `info`: Informational messages
- `debug`: Debug messages

### 5. Testing Strategy

**Test Categories:**
- **Unit Tests**: Individual functions and methods
- **Integration Tests**: API endpoints with database
- **E2E Tests**: Complete user workflows

**Testing Tools:**
- Jest for test framework
- Supertest for HTTP testing
- MongoDB Memory Server for test database

### 6. Configuration Management

**Environment-based Configuration:**
```javascript
const config = {
  server: {
    port: process.env.PORT || 3000,
    env: process.env.NODE_ENV || 'development'
  },
  database: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/api'
  },
  // ... more configuration
};
```

## 🛠️ Available Scripts

| Script | Description |
|--------|-------------|
| `npm start` | Start production server |
| `npm run dev` | Start development server with auto-reload |
| `npm test` | Run all tests with coverage |
| `npm run test:watch` | Run tests in watch mode |
| `npm run lint` | Run ESLint for code quality |
| `npm run lint:fix` | Fix ESLint issues automatically |
| `npm run format` | Format code with Prettier |
| `npm run validate` | Run linting and tests |

## 📖 Learning Path

### Beginner Level
1. **Project Setup**: Understanding package.json and dependencies
2. **Basic Express**: Routes, middleware, and request handling
3. **Database Integration**: MongoDB connection and basic operations
4. **Environment Configuration**: Managing different environments

### Intermediate Level
1. **Authentication**: JWT implementation and user management
2. **Validation**: Input validation and error handling
3. **Security**: Implementing security best practices
4. **Testing**: Writing unit and integration tests

### Advanced Level
1. **Performance**: Database optimization and caching
2. **Monitoring**: Logging and application monitoring
3. **Deployment**: Production deployment strategies
4. **Scalability**: Load balancing and microservices patterns

## 🔍 Key Concepts Explained

### JWT Authentication Flow
```
1. User registers/logs in with credentials
2. Server validates credentials
3. Server generates access token (short-lived) + refresh token (long-lived)
4. Client stores tokens securely
5. Client includes access token in requests
6. Server validates token on each request
7. When access token expires, use refresh token to get new tokens
```

### Rate Limiting Strategy
```
- Global rate limit: 100 requests per 15 minutes per IP
- Auth endpoints: 5 requests per 15 minutes per IP
- User-specific limits: 1000 requests per hour per user
- Burst protection: 10 requests per second
```

### Error Response Format
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "email",
      "message": "Email is required"
    }
  ],
  "requestId": "abc123",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## 🚧 Next Steps

After mastering this foundation, consider exploring:

1. **Microservices Architecture**
2. **GraphQL APIs**
3. **Real-time Features** (WebSockets, Server-Sent Events)
4. **Advanced Caching** (Redis, CDN)
5. **Message Queues** (Bull, RabbitMQ)
6. **Container Deployment** (Docker, Kubernetes)
7. **API Gateway Patterns**
8. **Event-Driven Architecture**

## 📚 Additional Resources

- [Express.js Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)
- [Node.js Security Checklist](https://blog.risingstack.com/node-js-security-checklist/)
- [MongoDB Performance Best Practices](https://docs.mongodb.com/manual/administration/analyzing-mongodb-performance/)
- [JWT Best Practices](https://tools.ietf.org/html/rfc8725)

## 🤝 Contributing

This is a learning project, but contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Add tests for new features
4. Ensure all tests pass
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

---

**Happy Learning! 🚀**

This project is designed to be your comprehensive guide to building production-ready Node.js APIs. Take your time with each concept, experiment with the code, and don't hesitate to break things to learn how they work!
