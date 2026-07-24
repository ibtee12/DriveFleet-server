# DriveFleet Server API

RESTful API backend for **DriveFleet Car Rental Platform** powered by Node.js, Express, and MongoDB.

## Features
- **JWT Cookie Auth**: Issued at `/jwt` and cleared at `/logout` using HTTPOnly cookies.
- **Car Listings CRUD**: Supports `$regex` search, `$in` category filter, pagination/sorting.
- **Booking Engine**: Atomically increments vehicle `bookingCount` via MongoDB `$inc`.
- **Protected Routes**: Middleware verification for user-specific operations.

## Environment Variables (.env)
```env
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/drivefleet
JWT_SECRET=your_jwt_secret_key
CLIENT_URL=http://localhost:5173
```
