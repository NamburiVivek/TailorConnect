import app from './app.js';
import { env } from './config/env.js';
import { getFirebaseAdminApp } from './config/firebaseAdmin.js';

getFirebaseAdminApp();

app.listen(env.port, () => {
  console.log(`SHAPE backend listening on http://localhost:${env.port} (${env.nodeEnv})`);
});
