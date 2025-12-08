require("dotenv").config({ path: "./src/config/.env" });

console.log("Loaded MONGO_URI:", process.env.MONGO_URI);

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

// MODELS
const User = require("./src/models/User");
const Route = require("./src/models/Route");
const TripSchedule = require("./src/models/TripSchedule");
const ShuttleStatus = require("./src/models/ShuttleStatus");
const DriverApplication = require("./src/models/DriverApplication");

async function seed() {
    try {
        console.log("Connecting to MongoDB...");
        await mongoose.connect(process.env.MONGO_URI);
        console.log("Connected.");

        // CLEAR OLD DATA
        await User.deleteMany({});
        await Route.deleteMany({});
        await TripSchedule.deleteMany({});
        await ShuttleStatus.deleteMany({});
        await DriverApplication.deleteMany({});
        console.log("Old data cleared.");

        // HASH PASSWORD
        const hashedPassword = await bcrypt.hash("password", 10);

        // CREATE USERS
        const admin = await User.create({
            name: "Admin User",
            email: "admin@example.com",
            passwordHash: hashedPassword,
            role: "admin"
        });

        const driver = await User.create({
            name: "John Driver",
            email: "driver@example.com",
            passwordHash: hashedPassword,
            role: "driver"
        });

        const passenger = await User.create({
            name: "Sara Passenger",
            email: "passenger@example.com",
            passwordHash: hashedPassword,
            role: "passenger"
        });

        console.log("Users created.");

        // CREATE ROUTE
        const route = await Route.create({
            name: "Campus Loop Route",
            stops: [
                { name: "Gate A", lat: 14.6589, lng: 121.0290 },
                { name: "Building 1", lat: 14.6595, lng: 121.0280 },
                { name: "Library", lat: 14.6601, lng: 121.0270 },
                { name: "Dormitory", lat: 14.6610, lng: 121.0260 }
            ]
        });

        console.log("Route created.");

        // SHUTTLE STATUS
        await ShuttleStatus.create({
            shuttleId: "shuttle-01",
            driverId: driver._id,
            routeId: route._id,
            active: true,
            location: { lat: 14.6589, lng: 121.0290 }
        });

        console.log("Shuttle status created.");

        // TRIP SCHEDULE
        const now = new Date();
        const departure = new Date(now.getTime() + 5 * 60000);  // 5 minutes from now
        const arrival = new Date(now.getTime() + 35 * 60000);   // 35 minutes from now

        const trip = await TripSchedule.create({
            route: route._id,
            driver: driver._id,
            shuttleId: "shuttle-01",
            departureTime: departure,
            arrivalTime: arrival,
            status: "scheduled"
        });

        console.log("Trip schedule created:", trip._id);

        console.log("\n🌱 SEEDING COMPLETE!");
        console.log("Admin login: admin@example.com / password");
        console.log("Driver login: driver@example.com / password");
        console.log("Passenger login: passenger@example.com / password");

        process.exit();
    } catch (err) {
        console.error("Seed error:", err);
        process.exit(1);
    }
}

seed();
