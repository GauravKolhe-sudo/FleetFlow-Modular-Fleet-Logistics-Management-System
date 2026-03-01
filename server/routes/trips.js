const express = require('express');
const router = express.Router();
const { getTrips, getTripById, createTrip, completeTrip, cancelTrip } = require('../controllers/tripController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, getTrips);
router.get('/:id', protect, getTripById);
router.post('/', protect, createTrip);
router.patch('/:id/complete', protect, completeTrip);
router.patch('/:id/cancel', protect, cancelTrip);

module.exports = router;
