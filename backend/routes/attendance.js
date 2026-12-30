const express = require('express');
const auth = require('../middleware/auth');
const ctrl = require('../controllers/attendanceController');

const router = express.Router();

router.use(auth);
router.get('/', ctrl.getByDate);
router.post('/', ctrl.save);

module.exports = router;
