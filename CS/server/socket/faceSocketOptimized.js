const FaceSession = require('../models/FaceSession');
const Student = require('../models/Student');

const sessionCache = new Map();
const CACHE_TTL = 60000;

function getSessionFromCache(sessionId) {
  const cached = sessionCache.get(sessionId);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }
  sessionCache.delete(sessionId);
  return null;
}

function cacheSession(sessionId, data) {
  sessionCache.set(sessionId, {
    data,
    timestamp: Date.now()
  });
}

function clearExpiredCache() {
  const now = Date.now();
  for (const [key, value] of sessionCache.entries()) {
    if (now - value.timestamp > CACHE_TTL * 2) {
      sessionCache.delete(key);
    }
  }
}

module.exports = (io) => {
  clearExpiredCache();
  
  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    socket.on('initiate_face_auth', async (data) => {
      try {
        const { enrollment } = data;
        const { v4: uuidv4 } = require('uuid');
        const sessionId = uuidv4();

        let enrollmentId = null;
        if (enrollment) {
          const student = await Student.findOne({ enrollment }).select('enrollment').lean();
          if (student) {
            enrollmentId = student.enrollment;
          }
        }

        const session = new FaceSession({
          sessionId,
          enrollment: enrollmentId,
          status: 'processing'
        });

        await session.save();
        cacheSession(sessionId, session);

        socket.emit('session_initiated', {
          sessionId,
          status: 'ready'
        });
      } catch (error) {
        socket.emit('session_error', { message: error.message });
      }
    });

    socket.on('send_frame', async (data) => {
      try {
        const { sessionId, frameData, liveness, deepfake, recognition } = data;

        let session = getSessionFromCache(sessionId);
        
        if (!session) {
          session = await FaceSession.findOne({ sessionId });
          if (!session) {
            socket.emit('session_error', { message: 'Session not found' });
            return;
          }
        }

        session.frameCount++;

        if (liveness) {
          session.livenessResults.push({
            timestamp: new Date(),
            isLive: liveness.isLive,
            confidence: liveness.confidence
          });
        }

        if (deepfake) {
          session.deepfakeResults.push({
            timestamp: new Date(),
            isDeepfake: deepfake.isDeepfake,
            confidence: deepfake.confidence
          });
        }

        if (recognition) {
          session.recognitionResults.push({
            timestamp: new Date(),
            enrollmentMatch: recognition.enrollment,
            confidence: recognition.confidence
          });

          if (recognition.enrollment && recognition.confidence > 70) {
            session.matchedEnrollment = recognition.enrollment;
          }
        }

        await session.save();
        cacheSession(sessionId, session);

        const analysis = getSessionAnalysis(session);

        socket.emit('frame_processed', {
          sessionId,
          frameCount: session.frameCount,
          analysis,
          status: analysis.recommendedAction
        });

        if (analysis.recommendedAction === 'APPROVED') {
          session.status = 'verified';
          await session.save();

          socket.emit('authentication_success', {
            sessionId,
            enrollment: session.matchedEnrollment,
            confidence: analysis.recognitionConfidence,
            overallConfidence: analysis.overallConfidence
          });
        }
      } catch (error) {
        socket.emit('processing_error', { message: error.message });
      }
    });

    socket.on('end_session', async (data) => {
      try {
        const { sessionId } = data;

        let session = getSessionFromCache(sessionId);
        if (!session) {
          session = await FaceSession.findOne({ sessionId });
        }

        if (session) {
          session.status = 'failed';
          session.endTime = new Date();
          await session.save();
        }

        sessionCache.delete(sessionId);

        socket.emit('session_ended', { status: 'closed' });
      } catch (error) {
        socket.emit('session_error', { message: error.message });
      }
    });

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });
  });
};

const getSessionAnalysis = (session) => {
  const calculateAverage = (results, field) => {
    if (!results || results.length === 0) return 0;
    const sum = results.reduce((acc, r) => acc + (r[field] || 0), 0);
    return sum / results.length;
  };

  const livenessAvg = calculateAverage(session.livenessResults, 'confidence');
  const deepfakeAvg = calculateAverage(session.deepfakeResults, 'confidence');
  const recognitionConfidence = session.recognitionResults.length > 0
    ? session.recognitionResults[session.recognitionResults.length - 1].confidence
    : 0;

  const deepfakeFree = session.deepfakeResults.every(r => !r.isDeepfake);

  const overallConfidence = (
    livenessAvg * 0.4 +
    (deepfakeFree ? 100 : 0) * 0.3 +
    recognitionConfidence * 0.3
  );

  let recommendedAction = 'NEEDS_ATTENTION';
  if (livenessAvg < 0.3) {
    recommendedAction = 'RETRY_LIVENESS';
  } else if (deepfakeAvg > 0.5) {
    recommendedAction = 'DEEPFAKE_DETECTED';
  } else if (recognitionConfidence < 60) {
    recommendedAction = 'RECOGNITION_FAILED';
  } else if (recognitionConfidence >= 70 && livenessAvg >= 0.7) {
    recommendedAction = 'APPROVED';
  }

  return {
    frameCount: session.frameCount,
    livenessScore: livenessAvg,
    deepfakeScore: deepfakeAvg,
    recognitionConfidence,
    overallConfidence,
    matchedEnrollment: session.matchedEnrollment,
    recommendedAction
  };
};
