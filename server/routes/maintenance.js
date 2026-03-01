const express = require('express');
const router = express.Router();
const { getMaintenanceLogs, createMaintenanceLog, completeMaintenance, deleteMaintenanceLog } = require('../controllers/maintenanceController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, getMaintenanceLogs);
router.post('/', protect, createMaintenanceLog);
router.patch('/:id/complete', protect, completeMaintenance);
router.delete('/:id', protect, deleteMaintenanceLog);

module.exports = router;
