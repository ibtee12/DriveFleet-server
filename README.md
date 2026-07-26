<div align="center">

# 🌐 DriveFleet Server API — Enterprise RESTful Engine

[![Node.js](https://img.shields.io/badge/Node.js-v18+-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-4.19-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas_v6.8-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![JWT](https://img.shields.io/badge/JWT-Protected-000000?style=for-the-badge&logo=json-web-tokens&logoColor=white)](https://jwt.io/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)

**DriveFleet Server** is a robust, production-ready RESTful backend built with **Node.js**, **Express.js**, and the official **MongoDB Driver**. It provides authentication services, fleet query pipelines, atomic reservation logic, and owner management endpoints for the DriveFleet Car Rental Platform.

[API Root Endpoint](https://drive-fleet-server.vercel.app) • [Client Repository](https://github.com/ibtee12/DriveFleet-client)

</div>

---

## 📋 Table of Contents

- [Backend Architecture](#-backend-architecture)
- [Key Features & Database Operators](#-key-features--database-operators)
- [Directory Structure](#-directory-structure)
- [API Reference & Payload Schemas](#-api-reference--payload-schemas)
  - [Authentication Routes](#1-authentication-routes)
  - [Cars / Fleet Routes](#2-cars--fleet-routes)
  - [Bookings Routes](#3-bookings-routes)
- [Environment Setup](#-environment-setup)
- [Local Installation & Development](#-local-installation--development)
- [Security & Middleware](#-security--middleware)
- [Deployment Guide](#-deployment-guide)
- [License](#-license)

---

## 🏗 Backend Architecture

DriveFleet Server adopts a stateless, lightweight RESTful architecture:

```text
 Client (React 18)  <--->  CORS & Cookie Parser  <--->  Express API Server
                                                             │
                                          ┌──────────────────┴──────────────────┐
                                          ▼                                     ▼
                                Authentication Guard                    MongoDB Node Driver
                              (verifyToken Middleware)                 (Atlas Cluster / DB)
```

- **Express Middleware Pipeline**: Request logging, JSON parsing, cookie handling, CORS origin checks, and token validation.
- **Database Connection**: Asynchronous initialization with MongoDB Driver `MongoClient` targeting the `drivefleet` database with auto-seeding capabilities.
- **Session Model**: Stateless authentication powered by signed JSON Web Tokens (`jwt.sign`) delivered via secure `HTTPOnly` cookies.

---

## 🌟 Key Features & Database Operators

### 1. 🔑 Dual Token Authentication (`/jwt` & `/logout`)
- Issues 7-day signed JWT tokens containing user metadata (`user.email`).
- Sets `HTTPOnly`, `SameSite: 'strict'/'none'`, and `Secure` attributes based on environment (`NODE_ENV`).
- Clears tokens cleanly upon user sign-out.

### 2. 🔍 Advanced Query Pipelines (`$regex` & `$in`)
- **Multi-Field Search**: Utilizes MongoDB `$regex` with case-insensitive option (`$options: 'i'`) to search across `carModel`, `location`, and `description`.
- **Category Filtering**: Uses MongoDB `$in` operator to filter vehicles matching body types (*Electric, Luxury, SUV, Sedan*).
- **Sorting Pipelines**: Sorts fleet results dynamically by daily rental rate (`rentalPrice: 1/-1`) or recency (`dateAdded: 1/-1`).

### 3. ⚡ Atomic Booking Counter (`$inc`)
- When a customer submits a new reservation, the server executes an atomic `$inc` update on the targeted car document in `carsCollection`:
  ```javascript
  await carsCollection.updateOne(
    { _id: new ObjectId(booking.carId) },
    { $inc: { bookingCount: 1 } }
  );
  ```

### 4. 🌱 Automatic Database Seeding
- On server startup, if the `cars` collection is empty, the database automatically seeds 6 initial luxury fleet entries (Tesla Model S Plaid, Porsche 911, Range Rover, etc.).

---

## 📁 Directory Structure

```text
server/
├── middleware/
│   └── verifyToken.js      # JWT Cookie & Authorization header guard
├── index.js                # Express app, routes, & MongoDB initialization
├── .env.example            # Environment setup sample
├── package.json            # Server dependencies & launch scripts
└── README.md               # Backend documentation
```

---

## 📡 API Reference & Payload Schemas

### 1. Authentication Routes

#### `POST /jwt`
Generates a JWT authorization token and attaches an `HTTPOnly` cookie to the response.

- **Request Body**:
  ```json
  {
    "email": "user@example.com"
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "success": true,
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6Ik..."
  }
  ```

#### `POST /logout`
Clears the `token` cookie.

- **Response `200 OK`**:
  ```json
  {
    "success": true,
    "message": "Logged out successfully"
  }
  ```

---

### 2. Cars / Fleet Routes

#### `GET /cars`
Retrieves all cars matching search, category, or sorting filters.

- **Query Parameters**:
  - `search` *(optional)*: Search string matching model, location, or description.
  - `category` *(optional)*: `Electric` | `Luxury` | `SUV` | `Sedan`
  - `sort` *(optional)*: `price-asc` | `price-desc` | `date-asc`

- **cURL Example**:
  ```bash
  curl -X GET "http://localhost:5000/cars?search=Tesla&category=Electric&sort=price-asc"
  ```

#### `GET /cars/featured`
Returns top 6 popular vehicles sorted by `bookingCount` descending.

#### `GET /cars/:id`
Retrieves details for a single vehicle listing by MongoDB `ObjectId`.

#### `GET /cars/user/:email` *(Protected 🔒)*
Retrieves all car listings uploaded by the specified user email address.

#### `POST /cars` *(Protected 🔒)*
Creates a new car listing.

- **Request Body**:
  ```json
  {
    "carModel": "Porsche Taycan Turbo S",
    "rentalPrice": 240,
    "carType": "Electric",
    "imageUrl": "https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e",
    "seatCapacity": 4,
    "location": "San Francisco, CA",
    "description": "All-electric sports car delivering instantaneous torque.",
    "availability": "Available"
  }
  ```

#### `PATCH /cars/:id` *(Protected 🔒)*
Updates an existing car listing (Owner verification enforced).

#### `DELETE /cars/:id` *(Protected 🔒)*
Deletes a car listing from the fleet (Owner verification enforced).

---

### 3. Bookings Routes

#### `POST /bookings` *(Protected 🔒)*
Creates a booking record and increments the car's `bookingCount` by `1`.

- **Request Body**:
  ```json
  {
    "carId": "66a7b1c2e3f4a5b6c7d8e9f0",
    "carModel": "Tesla Model S Plaid",
    "imageUrl": "https://images.unsplash.com/photo-1617788138017-80ad40651399",
    "rentalPrice": 180,
    "location": "Los Angeles, CA",
    "startDate": "2026-08-01",
    "endDate": "2026-08-05",
    "totalPrice": 720,
    "withChauffeur": true,
    "specialNotes": "Clean interior check requested."
  }
  ```

#### `GET /bookings/user/:email` *(Protected 🔒)*
Retrieves all reservations for the authenticated user.

#### `DELETE /bookings/:id` *(Protected 🔒)*
Cancels a user's booking reservation.

---

## 🔐 Environment Setup

Create a `.env` file in the root of the `server/` directory:

```env
# Server Port Configuration
PORT=5000

# Database Connection String
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/drivefleet?retryWrites=true&w=majority

# JWT Authentication Secret
JWT_SECRET=your_jwt_secret_key_here

# Allowed Client Origin (CORS)
CLIENT_URL=http://localhost:5173

# Node Environment Mode
NODE_ENV=development
```

---

## ⚡ Local Installation & Development

### 1. Install Dependencies
```bash
cd server
npm install
```

### 2. Run Development Server (with Auto-Reload)
```bash
npm run dev
```
*Uses Node's native watch mode (`node --watch index.js`).*

### 3. Run Production Server
```bash
npm start
```

---

## 🛡️ Security & Middleware

- **`verifyToken` Middleware**:
  - Reads authorization token from HTTPOnly cookie (`req.cookies.token`) or Bearer header (`req.headers.authorization`).
  - Verifies signature against `JWT_SECRET`.
  - Rejects unauthorized requests with `401 Unauthorized` or `403 Forbidden`.
- **CORS Credentials Configuration**:
  - Configured with `credentials: true` to support HTTP cookies across client origins.
- **ObjectId Validation**:
  - Verifies hex string validity with `ObjectId.isValid(id)` before database query execution to prevent crashing or injection vectors.

---

## 🚀 Deployment Guide

### Deploying to Vercel

1. Create a `vercel.json` file in the `server` root:
   ```json
   {
     "version": 2,
     "builds": [{ "src": "index.js", "use": "@vercel/node" }],
     "routes": [{ "src": "/(.*)", "dest": "index.js" }]
   }
   ```
2. Set Environment Variables (`MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, `NODE_ENV=production`) in Vercel Dashboard.
3. Deploy via Vercel CLI:
   ```bash
   vercel --prod
   ```

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

---

<div align="center">

Powered by **DriveFleet Server API**

</div>
