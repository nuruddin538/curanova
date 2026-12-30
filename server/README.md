# CuraNova – Backend API

The CuraNova backend is a RESTful API built with Node.js, Express.js, TypeScript, and MongoDB. It powers the healthcare management platform and handles authentication, authorization, business logic, data management, and third-party integrations.

## 🌐 Live Demo

🔗 [Frontend Live Site](https://curanova-client.vercel.app)
🔗 [Backend Live Site](https://curanova-server.vercel.app)

## 📂 Github Repository

🔗[Frontend Github Repository](https://github.com/nuruddin538/curanova)
🔗[Backend Github Repository](https://github.com/nuruddin538/curanova)

<!-- Add your project screenshot here -->

## ![DevStack Preview](https://i.ibb.co.com/9m1rL7cN/curanova.png)

## Overview

The backend provides centralized API services for patients, doctors, clinic operators, and administrators.

It follows a modular architecture to keep controllers, models, middleware, routes, and business logic maintainable and scalable.

## Technology Stack

- Node.js
- Express.js
- TypeScript
- MongoDB
- Mongoose
- Better Auth
- Zod
- JOSE
- Helmet
- Express Rate Limit

## Main Features

### Authentication & Authorization

- Authentication with Better Auth
- Google OAuth integration
- JWT-based API authentication
- Role-based access control
- Protected API endpoints
- User profile and account status management

### Patient Management

- Patient profile management
- Appointment booking
- Saved Specialists / Wishlist
- Payment records
- Support ticket management

### Doctor Management

- Doctor applications
- Doctor verification
- Specialist verification
- Appointment management
- Consultation and prescription workflows

### Operator & Clinic Management

- Operator applications
- Clinic registration and approval
- Doctor-clinic association
- Appointment scheduling
- Clinic management and analytics

### Admin Management

- User and role management
- Doctor and operator management
- Department management
- Appointment monitoring
- Payment management
- Support ticket administration
- Audit logging
- Platform settings

### AI Integration

- Google Gemini API integration
- AI healthcare assistant endpoint
- Model fallback and error handling

### Payment Integration

- SSLCommerz integration
- Stripe integration
- Payment transaction management
- Payment status handling

## Project Structure

```text
server/
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middlewares/
│   ├── models/
│   ├── modules/
│   │   ├── ai/
│   │   ├── doctors/
│   │   └── ...
│   ├── routes/
│   ├── services/
│   ├── utils/
│   └── ...
├── package.json
├── tsconfig.json
└── .env.example
```

## Installation

Clone the repository:

```bash
git clone YOUR_REPOSITORY_URL
```

Navigate to the backend directory:

```bash
cd server
```

Install dependencies:

```bash
npm install
```

## Environment Variables

Create a `.env` file in the server directory.

Configure the required variables for your environment.

Typical configuration includes:

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=your_mongodb_connection_string
BETTER_AUTH_SECRET=your_auth_secret
BETTER_AUTH_URL=http://localhost:3000
GEMINI_API_KEY=your_gemini_api_key
```

Payment provider credentials and other integration settings must also be configured according to the backend implementation.

**Important:** Never commit `.env` files or expose API keys, database credentials, or payment secrets publicly.

## Run Development Server

```bash
npm run dev
```

The local API server is expected to run at:

```text
http://localhost:5000
```

## API Health Check

```text
GET /api/v1/health
```

## Production Build

Compile TypeScript:

```bash
npm run build
```

Start the production server:

```bash
npm run start
```

## Database

CuraNova uses MongoDB with Mongoose for persistent application data.

The database stores information related to:

- Users and profiles
- Doctors and applications
- Clinics and operators
- Appointments and schedules
- Payments
- Saved specialists
- Support tickets
- Audit logs
- Platform settings

## Security

The backend uses security-focused middleware and authentication mechanisms, including:

- JWT verification
- Role-based authorization
- Request validation
- HTTP security headers
- Rate limiting
- Protected routes
- Environment-based secrets

## Deployment

The backend can be deployed to Vercel or another compatible Node.js hosting provider.

Before deployment:

1. Configure all production environment variables.
2. Configure MongoDB Atlas access.
3. Set the correct authentication issuer and URLs.
4. Configure frontend origins in CORS.
5. Configure third-party API credentials.
6. Verify the production API health endpoint.

## Project

**CuraNova – Modern Healthcare Management Platform**

Built with Node.js, Express.js, TypeScript, MongoDB, and modern backend technologies.
