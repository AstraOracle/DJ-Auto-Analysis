import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import trackRoutes from './routes/tracks.js';
import playlistRoutes from './routes/playlists.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use('/api/tracks', trackRoutes);
app.use('/api/playlists', playlistRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`DJ Auto Analysis backend running on port ${PORT}`);
});