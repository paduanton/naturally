const { createMock } = require('./server.cjs');
const port = Number(process.env.PORT || 4301);
createMock().listen(port, '127.0.0.1', () => console.log(`Naturally mock: http://127.0.0.1:${port} (browser origin http://localhost:4200)`));
