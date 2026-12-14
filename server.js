require('dotenv').config();

const mongoose = require('mongoose');
const app = require('./app');

if (require.main === module) {
  const port = process.env.PORT || 3000;
  const server = app.listen(port, () => {
    console.log(`Site disponível em http://localhost:${port}`);
  });

  function shutdown(signal) {
    console.log(`${signal} recebido. Encerrando servidor...`);
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

module.exports = app;
