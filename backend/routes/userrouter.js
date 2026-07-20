const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');        // 👈 Import auth
const upload = require('../middleware/upload');
const {
  getAllUsers,
  searchUsers,
  getUserById,
  updateProfile,
} = require('../controllers/userController');

// 🔒 All routes below are protected
router.use(auth);   // 👈 This applies auth to every route in this file

router.get('/', getAllUsers);
router.get('/search', searchUsers);
router.get('/:id', getUserById);
router.put('/profile', upload.single('profilePic'), updateProfile);

module.exports = router;