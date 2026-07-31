import supertest from 'supertest';
import { getTestApp } from '../setup/testApp.js';

let cachedApp;
let cachedAgent;

export const getRequestAgent = async () => {
  if (!cachedAgent) {
    cachedApp = await getTestApp();
    cachedAgent = supertest(cachedApp);
  }
  return cachedAgent;
};

export const authHeader = (accessToken) => ({ Authorization: `Bearer ${accessToken}` });
