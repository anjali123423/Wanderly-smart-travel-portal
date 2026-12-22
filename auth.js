import jwt from 'jsonwebtoken';
export function auth(requiredRole) {
  return (req, res, next) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) return res.status(401).json({ message: 'Please login first.' });
    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET);
      if (requiredRole && req.user.role !== requiredRole) {
        return res.status(403).json({ message: 'Access denied.' });
      }
      next();
    } catch {
      return res.status(401).json({ message: 'Session expired. Please login again.' });
    }
  };
}
