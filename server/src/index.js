import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config.js';
import authRoutes from './routes/auth.js';
import bookRoutes from './routes/books.js';
import categoryRoutes from './routes/categories.js';
import issueRoutes from './routes/issues.js';
import userRoutes from './routes/users.js';
import statsRoutes from './routes/stats.js';
import contactRoutes from './routes/contact.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: config.clientUrls }));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

app.get('/api/health', (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));
app.use('/api/auth', authRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/issues', issueRoutes);
app.use('/api/users', userRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/contact', contactRoutes);

app.use('/api', (_req, res) => res.status(404).json({ error: 'Route not found' }));

// Express 5 forwards async errors here automatically.
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong on our side' : err.message });
});

app.listen(config.port, () => console.log(`📚 BookNest API running on http://localhost:${config.port}`));
