const cache = new Map();
const CACHE_TTL = 300000;

const cacheMiddleware = {
  set: (key, value, ttl = CACHE_TTL) => {
    const expires = Date.now() + ttl;
    cache.set(key, { value, expires });
  },

  get: (key) => {
    const item = cache.get(key);
    if (!item) return null;
    
    if (Date.now() > item.expires) {
      cache.delete(key);
      return null;
    }
    
    return item.value;
  },

  del: (key) => {
    cache.delete(key);
  },

  flush: () => {
    cache.clear();
  },

  wrap: (key, fn, ttl = CACHE_TTL) => {
    const cached = cacheMiddleware.get(key);
    if (cached !== null) {
      return Promise.resolve(cached);
    }
    return Promise.resolve(fn()).then(result => {
      cacheMiddleware.set(key, result, ttl);
      return result;
    });
  }
};

setInterval(() => {
  const now = Date.now();
  for (const [key, item] of cache.entries()) {
    if (now > item.expires) {
      cache.delete(key);
    }
  }
}, CACHE_TTL);

module.exports = cacheMiddleware;
