# 🚀 API Express

A powerful, modern API testing tool similar to Postman with advanced analysis capabilities. Built for internal use with React 19, Node.js, and MongoDB.

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Node](https://img.shields.io/badge/node-25.x-green)
![React](https://img.shields.io/badge/react-19.x-blue)
![TypeScript](https://img.shields.io/badge/typescript-5.x-blue)

## ✨ Features

### Core Features
- 🔐 **Guest Mode**: Test APIs without authentication
- 👤 **User Authentication**: Full account management with JWT
- 📁 **Collections**: Organize requests in collections with folders
- 🌍 **Environments**: Manage variables across different environments
- 🤝 **Collaboration**: Share collections with team members
- 📝 **Request Builder**: Support for all HTTP methods, headers, params, body types
- 👁️ **Response Viewer**: Beautiful syntax highlighting and formatting

### 🎯 Advanced Features (Unique!)
- 🔥 **Firewall Detection**: Identify WAF/firewall blockers (Cloudflare, AWS, Akamai, etc.)
- ✅ **API Validation**: Comprehensive endpoint validation and health checks
- 🔍 **Parameter Discovery**: Auto-discover supported parameters and methods
- 📊 **Metadata Extraction**: Extract technology stack and API information

### Technical Features
- 🌓 Dark/Light theme support
- 📑 Multi-tab interface
- 💾 Auto-save for authenticated users
- 🎨 Modern, responsive UI with Tailwind CSS
- ⚡ Fast and lightweight
- 🔄 Real-time updates ready

## 📋 Prerequisites

- **Node.js**: v25.x or higher
- **MongoDB**: v6.x or higher
- **npm**: v11.x or higher

## 🚀 Quick Start

### 1. Clone the Repository
```bash
git clone https://github.com/alt-tool-box/api-express-tool
```

### 2. Setup Backend

```bash
cd backend

# Install dependencies
npm install

# Create .env file
cat > .env << EOL
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://username:password@127.0.0.1:27017/?authSource=admin
DB_NAME=api_express
JWT_SECRET=api-express-secret-key-2025
JWT_EXPIRE=7d
FRONTEND_URL=http://localhost:5173
EOL

# Start development server
npm run dev
```

Backend will be running on: **http://localhost:5000**

### 3. Setup Frontend

```bash
cd frontend

# Install dependencies
npm install

# Create .env file
echo "VITE_API_URL=http://localhost:5000/api" > .env

# Start development server
npm run dev
```

Frontend will be running on: **http://localhost:5173**

### 4. Setup MongoDB

Make sure MongoDB is running:
```bash
# Check if MongoDB is running
mongosh mongodb://username:password@127.0.0.1:27017/

# Update credentials in backend/.env if needed
```

## 📚 Documentation

- [Requirements](./requirements.md) - Complete feature requirements
- [Suggestions](./SUGGESTIONS.md) - Enhancement ideas and recommendations
- [Implementation Guide](./IMPLEMENTATION_GUIDE.md) - Detailed implementation status

## 🏗️ Project Structure

```
API-Test/
├── backend/           # Node.js + Express backend
│   ├── src/
│   │   ├── config/    # Database configuration
│   │   ├── controllers/ # Route controllers
│   │   ├── models/    # MongoDB models
│   │   ├── routes/    # API routes
│   │   ├── middleware/ # Authentication, validation
│   │   ├── services/  # Business logic
│   │   └── types/     # TypeScript types
│   └── package.json
│
├── frontend/          # React 19 + Vite frontend
│   ├── src/
│   │   ├── components/ # React components
│   │   ├── pages/     # Page components
│   │   ├── store/     # State management (Zustand)
│   │   ├── services/  # API service layer
│   │   └── types/     # TypeScript types
│   └── package.json
│
├── requirements.md
├── SUGGESTIONS.md
└── IMPLEMENTATION_GUIDE.md
```

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get profile
- `PUT /api/auth/profile` - Update profile

### Collections
- `GET /api/collections` - Get all collections
- `POST /api/collections` - Create collection
- `PUT /api/collections/:id` - Update collection
- `DELETE /api/collections/:id` - Delete collection
- `POST /api/collections/:id/share` - Share collection

### Requests
- `GET /api/requests/collection/:id` - Get requests
- `POST /api/requests` - Create request
- `PUT /api/requests/:id` - Update request
- `DELETE /api/requests/:id` - Delete request

### Environments
- `GET /api/environments` - Get environments
- `POST /api/environments` - Create environment
- `PUT /api/environments/:id` - Update environment
- `DELETE /api/environments/:id` - Delete environment

### API Execution & Analysis
- `POST /api/execute` - Execute API request
- `POST /api/analyze/firewall` - Firewall detection
- `POST /api/analyze/validate` - Validate API
- `POST /api/analyze/parameters` - Discover parameters
- `POST /api/analyze/metadata` - Extract metadata

## 🧪 Testing

### Test API with cURL

```bash
# Health check
curl http://localhost:5000/api/health

# Execute a GET request
curl -X POST http://localhost:5000/api/execute \
  -H "Content-Type: application/json" \
  -d '{"method":"GET","url":"https://jsonplaceholder.typicode.com/posts/1"}'

# Analyze firewall
curl -X POST http://localhost:5000/api/analyze/firewall \
  -H "Content-Type: application/json" \
  -d '{"url":"https://example.com"}'
```

## 🛠️ Technologies

### Backend
- **Node.js 25** - JavaScript runtime
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **TypeScript** - Type safety
- **JWT** - Authentication
- **Axios** - HTTP client for API execution

### Frontend
- **React 19** - UI library
- **Vite** - Build tool
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Zustand** - State management
- **React Router** - Routing
- **Monaco Editor** - Code editor
- **Lucide Icons** - Icons

## 🎯 Use Cases

1. **API Development**: Test and debug APIs during development
2. **API Documentation**: Document API endpoints with examples
3. **Integration Testing**: Test third-party API integrations
4. **Security Analysis**: Analyze API security and firewall configurations
5. **Team Collaboration**: Share API collections with team members

## 🔒 Security

- JWT-based authentication
- Password hashing with bcrypt
- CORS protection
- Input validation
- Helmet.js for security headers
- Environment variables for sensitive data

## 📝 License

Internal use only.

## 👥 Contributing

This is an internal tool. For feature requests or bug reports, please contact the development team.

## 🆘 Support

For support, please refer to the [Implementation Guide](./IMPLEMENTATION_GUIDE.md) or contact the development team.

---

## 🎉 Status

- ✅ Backend: 100% Complete
- 🚧 Frontend: 70% Complete (UI components in progress)

**The backend is fully functional and tested. The frontend infrastructure is ready - UI components are being built.**

---

Made with ❤️ for efficient API testing

