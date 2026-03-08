const express = require("express");
const redis = require("redis");
const { v4: uuidv4 } = require("uuid");

const app = express();
app.use(express.json());

const client = redis.createClient();
client.connect();

const TOTAL_SEATS = 100;

// Initialize seats
async function initializeSeats() {
  const exists = await client.exists("available_seats");
  if (!exists) {
    await client.set("available_seats", TOTAL_SEATS);
  }
}

initializeSeats();

// Booking API
app.post("/api/book", async (req, res) => {

  const lockKey = "seat_lock";
  const lock = await client.set(lockKey, "locked", {
    NX: true,
    PX: 1000
  });

  if (!lock) {
    return res.status(429).json({
      success: false,
      message: "Seat currently being booked by another user"
    });
  }

  try {

    let seats = await client.get("available_seats");

    if (seats <= 0) {
      return res.json({
        success: false,
        message: "No seats available"
      });
    }

    seats--;

    await client.set("available_seats", seats);

    const bookingId = Date.now();

    res.json({
      success: true,
      bookingId: bookingId,
      remaining: seats
    });

  } finally {
    await client.del(lockKey);
  }

});

// Server
app.listen(3000, () => {
  console.log("Booking system running on port 3000");
});