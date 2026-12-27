module.exports = (handler, limit = 0) => {
  const windows = new Map();
  return async (req, res) => {
    if (limit) {
      const now = Date.now(),
        ip =
          req.headers["x-vercel-forwarded-for"] ||
          req.headers["x-real-ip"] ||
          req.socket.remoteAddress;
      if (windows.size > 2048)
        for (const [key, item] of windows)
          if (item.end <= now) windows.delete(key);
      let bucket = windows.get(ip);
      if (!bucket || bucket.end <= now)
        windows.set(ip, (bucket = { count: 0, end: now + 60000 }));
      if (++bucket.count > limit) return res.status(429).end();
    }
    const body =
      typeof req.body === "string"
        ? req.body
        : Buffer.isBuffer(req.body)
          ? req.body.toString()
          : JSON.stringify(req.body);
    const result = await handler({
      httpMethod: req.method,
      headers: req.headers,
      body,
    });
    for (const [name, value] of Object.entries(result.headers || {}))
      res.setHeader(name, value);
    res.statusCode = result.statusCode;
    res.end(
      result.isBase64Encoded ? Buffer.from(result.body, "base64") : result.body,
    );
  };
};
