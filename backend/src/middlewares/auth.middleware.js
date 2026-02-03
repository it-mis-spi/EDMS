import jwt from 'jsonwebtoken'

export default function auth(req, res, next) {
  try {
    const authHeader = req.headers.authorization
    const tokenFromQuery = req.query.token

    let token = null

    if (authHeader?.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1]
    } else if (tokenFromQuery) {
      token = tokenFromQuery
    }

    if (!token) {
      return res.status(401).json({ message: 'Unauthorized' })
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    req.user = decoded

    next()
  } catch (err) {
    return res.status(401).json({ message: 'Invalid token' })
  }
}
