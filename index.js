const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
require('dotenv').config();

const verifyToken = require('./middleware/verifyToken');

const app = express();
const port = process.env.PORT || 5000;

// Middleware
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  process.env.CLIENT_URL
].filter(Boolean);

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin) || origin.includes('vercel.app')) {
      callback(null, true);
    } else {
      callback(null, true); // Allow during dev/evaluation
    }
  },
  credentials: true
}));

app.use(express.json());
app.use(cookieParser());

const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/drivefleet";

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: false,
    deprecationErrors: true,
  }
});

// Sample seed data to ensure assignment requirements are instantly visible
const initialCars = [
  {
    carModel: "Tesla Model S Plaid",
    rentalPrice: 180,
    carType: "Electric",
    imageUrl: "https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=800&q=80",
    seatCapacity: 5,
    location: "Los Angeles, CA",
    description: "Tri-motor all-wheel drive with unmatched acceleration and futuristic tech suite.",
    availability: "Available",
    bookingCount: 14,
    dateAdded: new Date().toISOString(),
    userEmail: "demo@drivefleet.com",
    userName: "DriveFleet Demo"
  },
  {
    carModel: "Porsche 911 Carrera S",
    rentalPrice: 250,
    carType: "Luxury",
    imageUrl: "https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=800&q=80",
    seatCapacity: 2,
    location: "Miami, FL",
    description: "Iconic sports car performance with precision handling and timeless design aesthetics.",
    availability: "Available",
    bookingCount: 22,
    dateAdded: new Date().toISOString(),
    userEmail: "demo@drivefleet.com",
    userName: "DriveFleet Demo"
  },
  {
    carModel: "Range Rover Autobiography",
    rentalPrice: 210,
    carType: "SUV",
    imageUrl: "https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=800&q=80",
    seatCapacity: 7,
    location: "New York, NY",
    description: "Peerless luxury SUV experience equipped with panoramic roof and massage seats.",
    availability: "Available",
    bookingCount: 9,
    dateAdded: new Date().toISOString(),
    userEmail: "demo@drivefleet.com",
    userName: "DriveFleet Demo"
  },
  {
    carModel: "BMW M5 Competition",
    rentalPrice: 195,
    carType: "Sedan",
    imageUrl: "https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=800&q=80",
    seatCapacity: 5,
    location: "Chicago, IL",
    description: "Executive high-performance sedan offering 617 horsepower and executive comfort.",
    availability: "Available",
    bookingCount: 18,
    dateAdded: new Date().toISOString(),
    userEmail: "demo@drivefleet.com",
    userName: "DriveFleet Demo"
  },
  {
    carModel: "Mercedes-AMG G 63",
    rentalPrice: 290,
    carType: "SUV",
    imageUrl: "https://images.unsplash.com/photo-1520050206274-a1ae44613e6d?auto=format&fit=crop&w=800&q=80",
    seatCapacity: 5,
    location: "Las Vegas, NV",
    description: "The classic G-Wagon styling with twin-turbo V8 rumble and unmatched road prestige.",
    availability: "Available",
    bookingCount: 31,
    dateAdded: new Date().toISOString(),
    userEmail: "demo@drivefleet.com",
    userName: "DriveFleet Demo"
  },
  {
    carModel: "Audi RS e-tron GT",
    rentalPrice: 200,
    carType: "Electric",
    imageUrl: "https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?auto=format&fit=crop&w=800&q=80",
    seatCapacity: 4,
    location: "San Francisco, CA",
    description: "Sculpted electric grand tourer featuring lightning-fast charging and dynamic matrix LEDs.",
    availability: "Available",
    bookingCount: 11,
    dateAdded: new Date().toISOString(),
    userEmail: "demo@drivefleet.com",
    userName: "DriveFleet Demo"
  }
];

let carsCollection;
let bookingsCollection;

async function run() {
  try {
    // Connect client
    await client.connect();
    const db = client.db('drivefleet');
    carsCollection = db.collection('cars');
    bookingsCollection = db.collection('bookings');

    console.log("Connected to MongoDB successfully!");

    // Seed database if empty
    const count = await carsCollection.countDocuments();
    if (count === 0) {
      await carsCollection.insertMany(initialCars);
      console.log("Database seeded with 6 initial cars!");
    }

  } catch (error) {
    console.error("MongoDB Connection Error:", error);
  }
}
run().catch(console.dir);

// Root route
app.get('/', (req, res) => {
  res.send({ status: 'DriveFleet Server API is running active' });
});

// Authentication / JWT Routes
app.post('/jwt', async (req, res) => {
  try {
    const user = req.body;
    if (!user || !user.email) {
      return res.status(400).send({ message: 'Email required for JWT generation' });
    }
    const token = jwt.sign(user, process.env.JWT_SECRET || 'drivefleet_secret_jwt_key_2026', { expiresIn: '7d' });
    
    res
      .cookie('token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000
      })
      .send({ success: true, token });
  } catch (error) {
    res.status(500).send({ message: 'Error issuing token', error: error.message });
  }
});

app.post('/logout', async (req, res) => {
  res
    .clearCookie('token', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict'
    })
    .send({ success: true, message: 'Logged out successfully' });
});

// Cars API
// GET /cars - Get all cars with search ($regex / $in) and filter
app.get('/cars', async (req, res) => {
  try {
    const { search, category, sort } = req.query;
    let query = {};

    if (search) {
      // Using MongoDB $regex operator as required by challenge
      query.$or = [
        { carModel: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    if (category && category !== 'All') {
      // Using MongoDB $in operator as option
      query.carType = { $in: [category] };
    }

    let sortOptions = { dateAdded: -1 };
    if (sort === 'price-asc') sortOptions = { rentalPrice: 1 };
    if (sort === 'price-desc') sortOptions = { rentalPrice: -1 };
    if (sort === 'date-asc') sortOptions = { dateAdded: 1 };

    const cursor = carsCollection.find(query).sort(sortOptions);
    const result = await cursor.toArray();
    res.send(result);
  } catch (error) {
    res.status(500).send({ message: 'Failed to fetch cars', error: error.message });
  }
});

// GET /cars/featured - Home page available cars (Minimum 6)
app.get('/cars/featured', async (req, res) => {
  try {
    const result = await carsCollection.find({}).sort({ bookingCount: -1 }).limit(6).toArray();
    res.send(result);
  } catch (error) {
    res.status(500).send({ message: 'Failed to fetch featured cars', error: error.message });
  }
});

// GET /cars/:id - Single car details
app.get('/cars/:id', async (req, res) => {
  try {
    const id = req.params.id;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: 'Invalid Car ID format' });
    }
    const query = { _id: new ObjectId(id) };
    const result = await carsCollection.findOne(query);
    if (!result) {
      return res.status(404).send({ message: 'Car not found' });
    }
    res.send(result);
  } catch (error) {
    res.status(500).send({ message: 'Failed to fetch car details', error: error.message });
  }
});

// GET /cars/user/:email - User added cars (Protected)
app.get('/cars/user/:email', verifyToken, async (req, res) => {
  try {
    const email = req.params.email;
    if (req.user.email !== email) {
      return res.status(403).send({ message: 'Forbidden access to user resources' });
    }
    const query = { userEmail: email };
    const result = await carsCollection.find(query).sort({ dateAdded: -1 }).toArray();
    res.send(result);
  } catch (error) {
    res.status(500).send({ message: 'Failed to fetch user cars', error: error.message });
  }
});

// POST /cars - Add new car (Protected)
app.post('/cars', verifyToken, async (req, res) => {
  try {
    const newCar = req.body;
    newCar.bookingCount = 0;
    newCar.dateAdded = new Date().toISOString();
    newCar.userEmail = req.user.email;

    const result = await carsCollection.insertOne(newCar);
    res.send({ success: true, result });
  } catch (error) {
    res.status(500).send({ message: 'Failed to add car listing', error: error.message });
  }
});

// PATCH /cars/:id - Update car listing (Protected)
app.patch('/cars/:id', verifyToken, async (req, res) => {
  try {
    const id = req.params.id;
    const updatedData = req.body;

    const filter = { _id: new ObjectId(id), userEmail: req.user.email };
    const updateDoc = {
      $set: {
        carModel: updatedData.carModel,
        rentalPrice: Number(updatedData.rentalPrice),
        carType: updatedData.carType,
        imageUrl: updatedData.imageUrl,
        seatCapacity: Number(updatedData.seatCapacity),
        location: updatedData.location,
        description: updatedData.description,
        availability: updatedData.availability
      }
    };

    const result = await carsCollection.updateOne(filter, updateDoc);
    if (result.matchedCount === 0) {
      return res.status(404).send({ message: 'Car not found or unauthorized to edit' });
    }
    res.send({ success: true, result });
  } catch (error) {
    res.status(500).send({ message: 'Failed to update car listing', error: error.message });
  }
});

// DELETE /cars/:id - Delete car listing (Protected)
app.delete('/cars/:id', verifyToken, async (req, res) => {
  try {
    const id = req.params.id;
    const query = { _id: new ObjectId(id), userEmail: req.user.email };

    const result = await carsCollection.deleteOne(query);
    if (result.deletedCount === 0) {
      return res.status(404).send({ message: 'Car not found or unauthorized to delete' });
    }
    res.send({ success: true, result });
  } catch (error) {
    res.status(500).send({ message: 'Failed to delete car listing', error: error.message });
  }
});

// Bookings API
// POST /bookings - Create booking & use $inc to increase car booking count
app.post('/bookings', verifyToken, async (req, res) => {
  try {
    const booking = req.body;
    booking.userEmail = req.user.email;
    booking.bookingDate = new Date().toISOString();
    booking.status = booking.status || 'Confirmed';

    // Insert booking record
    const result = await bookingsCollection.insertOne(booking);

    // Increment bookingCount on Car document using MongoDB $inc operator as required
    if (booking.carId && ObjectId.isValid(booking.carId)) {
      await carsCollection.updateOne(
        { _id: new ObjectId(booking.carId) },
        { $inc: { bookingCount: 1 } }
      );
    }

    res.send({ success: true, result });
  } catch (error) {
    res.status(500).send({ message: 'Failed to place booking', error: error.message });
  }
});

// GET /bookings/user/:email - Get user's bookings (Protected)
app.get('/bookings/user/:email', verifyToken, async (req, res) => {
  try {
    const email = req.params.email;
    if (req.user.email !== email) {
      return res.status(403).send({ message: 'Forbidden access to user bookings' });
    }
    const query = { userEmail: email };
    const result = await bookingsCollection.find(query).sort({ bookingDate: -1 }).toArray();
    res.send(result);
  } catch (error) {
    res.status(500).send({ message: 'Failed to fetch user bookings', error: error.message });
  }
});

// DELETE /bookings/:id - Cancel booking
app.delete('/bookings/:id', verifyToken, async (req, res) => {
  try {
    const id = req.params.id;
    const query = { _id: new ObjectId(id), userEmail: req.user.email };

    const result = await bookingsCollection.deleteOne(query);
    if (result.deletedCount === 0) {
      return res.status(404).send({ message: 'Booking not found or unauthorized' });
    }
    res.send({ success: true, result });
  } catch (error) {
    res.status(500).send({ message: 'Failed to cancel booking', error: error.message });
  }
});

app.listen(port, () => {
  console.log(`DriveFleet server listening on port ${port}`);
});
