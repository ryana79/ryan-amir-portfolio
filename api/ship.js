module.exports = require("../lib/bridge")(
  require("../netlify/functions/ship").handler,
  60,
);
