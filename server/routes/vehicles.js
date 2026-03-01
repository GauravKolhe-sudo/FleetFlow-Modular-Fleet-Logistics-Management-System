const express = require('express');
const router = express.Router();
const { getVehicles, getVehicleById, createVehicle, updateVehicle, deleteVehicle, retireVehicle } = require('../controllers/vehicleController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, getVehicles);
router.get('/:id', protect, getVehicleById);
router.post('/', protect, createVehicle);
router.put('/:id', protect, updateVehicle);
router.delete('/:id', protect, deleteVehicle);
router.patch('/:id/retire', protect, retireVehicle);

module.exports = router;
