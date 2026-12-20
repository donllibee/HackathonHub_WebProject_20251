const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const errorHandler = require('./middleware/error');

function createApp({ clientOrigin, authSecurityConfig = require('./config/authSecurity').readSecurity(), recoveryConfig = require('./config/recovery')(), emailChangeConfig = require('./config/emailChange')(), isDatabaseReady = () => mongoose.connection.readyState === 1 }) {
  const app = express();
  app.locals.authSecurityConfig = authSecurityConfig;
  app.locals.recoveryConfig = recoveryConfig;
  app.locals.emailChangeConfig = emailChangeConfig;
  app.set('trust proxy', authSecurityConfig.trustProxy);
  app.disable('x-powered-by');
  app.use(cors({
    exposedHeaders: ['Retry-After', 'X-Email-Change-User-Id'],
    origin(origin, callback) {
      if (!origin || origin === clientOrigin) return callback(null, true);
      const error = new Error('Origin rejected');
      error.status = 403;
      return callback(error);
    },
  }));
  app.use(express.json({ limit: '100kb' }));
  app.use('/api/admin/users', require('./routes/adminUsers.routes'));
  app.use('/api/admin/statistics', require('./routes/adminStatistics.routes'));
  app.use('/api/users', require('./routes/userProfile.routes'));
  app.use('/api/profile', require('./routes/profile.routes'));
  app.use('/api/auth', require('./routes/auth.routes'));
  app.use('/api', require('./routes/hackathon.routes'));
  app.use('/api/my-tasks', require('./routes/personalTasks.routes'));
  app.use('/api/teams', require('./routes/team.routes'));
  app.use('/api/registrations', require('./routes/registration.routes'));
  app.use('/api/schedule', require('./routes/schedule.routes'));
  app.use('/api/dashboard', require('./routes/dashboard.routes'));

  const router = express.Router();
  router.get('/health', (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (!isDatabaseReady()) {
      return res.status(503).json({ message: 'Database chưa sẵn sàng.' });
    }
    return res.status(200).json({ status: 'ok' });
  });
  app.use('/api', router);
  app.use((req, res) => res.status(404).json({ message: 'Không tìm thấy endpoint.' }));
  app.use(errorHandler);
  return app;
}

module.exports = createApp;
