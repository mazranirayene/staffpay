const express = require('express');
const auth = require('../middleware/auth');
const ctrl = require('../controllers/reportController');

const router = express.Router();

router.use(auth);
router.get('/:id', ctrl.getOne);
router.put('/:id', ctrl.update);
router.delete('/:id', ctrl.remove);
router.post('/:id/refresh', ctrl.refresh);
router.get('/:id/pdf', ctrl.pdf);

module.exports = router;
