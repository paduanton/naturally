const mock = { target: 'http://localhost:4301', changeOrigin: false };
module.exports = {
  '/api/v1': { ...mock },
  // Only the synthetic inbox for this mock browser session. Never proxy reset or expiry controls.
  '/__mock/identity/mailbox': { ...mock },
};
