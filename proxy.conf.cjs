// Change only the upstream target, never the browser Origin or Host.
module.exports = { '/api/v1': { target: 'http://127.0.0.1:8080', changeOrigin: false } };
