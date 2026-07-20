const jwt = require('jsonwebtoken');
const User = require('../model/user.js');

module.exports = async (req, res, next) => {
  let token = req.header('Authorization');
  if (!token) return res.status(401).json({ msg: 'No token, authorization denied' });

  if (token.startsWith('Bearer ')) token = token.slice(7, token.length).trimLeft();

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password');
    if (!req.user) return res.status(401).json({ msg: 'Token is not valid' });
    next();
  } catch (err) {
    res.status(401).json({ msg: 'Token is not valid' });
  }
};