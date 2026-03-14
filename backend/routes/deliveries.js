const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/deliveriesController');
const auth = require('../middleware/auth');
router.get('/', ctrl.getAll);
router.post('/', auth, ctrl.create);
module.exports = router;
