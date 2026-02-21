const jwt = require('jsonwebtoken');
require('dotenv').config();

const protect = (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            // Get token from header
            // Log header for debugging token issues
            console.log('auth header raw:', req.headers.authorization);
            token = req.headers.authorization.split(' ')[1];

            // Handle cases where the token was accidentally serialized as JSON or wrapped in quotes
            if (typeof token === 'string') {
                const t = token.trim();
                if (t.startsWith('{') || t.startsWith('%7B')) {
                    try {
                        const parsed = JSON.parse(decodeURIComponent(t));
                        token = parsed.token || parsed.accessToken || parsed.auth || token;
                        console.log('auth header contained JSON, extracted token from parsed object');
                    } catch (e) {
                        // ignore parse errors
                    }
                }
                if ((token.startsWith('"') && token.endsWith('"')) || (token.startsWith("'") && token.endsWith("'"))) {
                    token = token.slice(1, -1);
                }
            }

            // Verify token
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            // Get user from the token payload
            req.user = decoded;
            return next();
        } catch (error) {
            console.error('Not authorized, token failed:', error && error.message ? error.message : error);
            return res.status(401).json({ message: 'Not authorized, token failed', error: error && error.message ? error.message : String(error) });
        }
    }

    // If we reach here token wasn't provided in expected format
    if (!token) {
        console.warn('No token present on request. Authorization header keys:', Object.keys(req.headers).filter(k => k.toLowerCase().includes('auth') || k.toLowerCase().includes('cookie')));
        return res.status(401).json({ message: 'Not authorized, no token' });
    }
};

const authorize = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ message: `User role '${req.user.role}' is not authorized to access this route` });
        }
        next();
    };
};

module.exports = { protect, authorize };