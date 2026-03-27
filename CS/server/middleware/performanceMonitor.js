class PerformanceMonitor {
  constructor() {
    this.metrics = {
      requests: [],
      dbQueries: [],
      socketEvents: []
    };
    this.maxMetrics = 1000;
  }

  recordRequest(method, path, duration, statusCode) {
    this.metrics.requests.push({
      timestamp: Date.now(),
      method,
      path,
      duration,
      statusCode
    });

    if (this.metrics.requests.length > this.maxMetrics) {
      this.metrics.requests.shift();
    }

    if (duration > 1000) {
      console.warn(`⚠️  Slow request: ${method} ${path} took ${duration}ms`);
    }
  }

  recordDbQuery(query, duration) {
    this.metrics.dbQueries.push({
      timestamp: Date.now(),
      query,
      duration
    });

    if (this.metrics.dbQueries.length > this.maxMetrics) {
      this.metrics.dbQueries.shift();
    }

    if (duration > 500) {
      console.warn(`⚠️  Slow DB query took ${duration}ms`);
    }
  }

  recordSocketEvent(event, duration) {
    this.metrics.socketEvents.push({
      timestamp: Date.now(),
      event,
      duration
    });

    if (this.metrics.socketEvents.length > this.maxMetrics) {
      this.metrics.socketEvents.shift();
    }
  }

  getStats() {
    const getAverage = (arr, field) => {
      if (arr.length === 0) return 0;
      return arr.reduce((sum, item) => sum + item[field], 0) / arr.length;
    };

    const getP95 = (arr, field) => {
      if (arr.length === 0) return 0;
      const sorted = arr.map(item => item[field]).sort((a, b) => a - b);
      return sorted[Math.floor(sorted.length * 0.95)];
    };

    return {
      requests: {
        total: this.metrics.requests.length,
        avgDuration: getAverage(this.metrics.requests, 'duration'),
        p95Duration: getP95(this.metrics.requests, 'duration'),
        byStatus: this.groupByStatus()
      },
      dbQueries: {
        total: this.metrics.dbQueries.length,
        avgDuration: getAverage(this.metrics.dbQueries, 'duration'),
        p95Duration: getP95(this.metrics.dbQueries, 'duration')
      },
      socketEvents: {
        total: this.metrics.socketEvents.length,
        avgDuration: getAverage(this.metrics.socketEvents, 'duration')
      }
    };
  }

  groupByStatus() {
    const status = {};
    this.metrics.requests.forEach(req => {
      status[req.statusCode] = (status[req.statusCode] || 0) + 1;
    });
    return status;
  }

  printStats() {
    const stats = this.getStats();
    console.log('\n📊 Performance Statistics:');
    console.log(`📈 Requests: ${stats.requests.total} (avg: ${stats.requests.avgDuration.toFixed(2)}ms, p95: ${stats.requests.p95Duration.toFixed(2)}ms)`);
    console.log(`🗄️  DB Queries: ${stats.dbQueries.total} (avg: ${stats.dbQueries.avgDuration.toFixed(2)}ms)`);
    console.log(`🔌 Socket Events: ${stats.socketEvents.total} (avg: ${stats.socketEvents.avgDuration.toFixed(2)}ms)`);
  }

  reset() {
    this.metrics = {
      requests: [],
      dbQueries: [],
      socketEvents: []
    };
  }
}

module.exports = new PerformanceMonitor();
