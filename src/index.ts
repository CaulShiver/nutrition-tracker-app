import { createApp } from './app.js';

const port = Number(process.env.PORT ?? 3000);
const app = createApp();

app.listen(port, () => {
  // Intentionally logs only non-sensitive startup info; raw transcripts are
  // never written to server logs (PRD: nutrition data is sensitive by default).
  console.log(`nutrition-tracking-api listening on http://localhost:${port}`);
});
