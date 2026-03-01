const express = require('express');
const router = express.Router();
const { getExpenses, createExpense, deleteExpense, getDashboardSummary, getVehicleCosts, getDriverPerformance } = require('../controllers/analyticsController');
const { protect } = require('../middleware/authMiddleware');

// Expense routes
router.get('/expenses', protect, getExpenses);
router.post('/expenses', protect, createExpense);
router.delete('/expenses/:id', protect, deleteExpense);

// Analytics routes
router.get('/summary', protect, getDashboardSummary);
router.get('/vehicle-costs', protect, getVehicleCosts);
router.get('/driver-performance', protect, getDriverPerformance);

module.exports = router;
