const express = require("express");
const redis = require("redis");
const bodyParser = require("body-parser");

const app = express();
app.use(bodyParser.json());

const client = redis.createClient();

client.connect();

const TOTAL_SEATS = 100;

// BOOK TICKET API
app.post("/api/book", async (req, res) => {

    const seatNumber = req.body.seat;

    const lockKey = `seat:${seatNumber}`;

    // check if seat is locked
    const isLocked = await client.get(lockKey);

    if (isLocked) {
        return res.json({
            success: false,
            message: "Seat already booked"
        });
    }

    // lock seat
    await client.set(lockKey, "locked");

    res.json({
        success: true,
        bookingId: Date.now(),
        remaining: TOTAL_SEATS - seatNumber
    });

});

app.listen(3000, () => {
    console.log("Booking system running on port 3000");
});