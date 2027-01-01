// A meeting server on this machine, so tests depend on nobody else: `node tools/meet.mjs [port]`, then open the game with `?meet=<port>`.
import { PeerServer } from 'peer';

const port = Number(process.argv[2] ?? 9010);
PeerServer({ port, path: '/' });
console.log(`meeting at ${port}`);
