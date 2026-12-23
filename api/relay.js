import http from 'node:http';
import { pairs } from '../server/pair.js';
const server = http.createServer((q, r) => { r.statusCode = 426; r.end('Redline Riot relay'); });
pairs(server);
export default server;
