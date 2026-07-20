const express = require('express');
const { register, login, getUser } = require('../controllers/authcontroler.js');
const auth = require('../middleware/auth.js');
const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', auth, getUser);

module.exports = router;