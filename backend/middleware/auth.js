const jwt = require('jsonwebtoken');
const pool = require('../db');

const auth = async (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');
        if (!token) {
            return res.status(401).json({ error: 'Authentication required' });
        }
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        const [roles] = await pool.execute('SELECT role FROM user_roles WHERE user_id = ?', [decoded.id]);
        
        req.user = {
            ...decoded,
            role: roles.length > 0 ? roles[0].role : null
        };
        
        next();
    } catch (err) {
        res.status(401).json({ error: 'Invalid or expired token' });
    }
};

module.exports = auth;
