module.exports = require("../lib/bridge")(
  require("../netlify/functions/agent").handler,
  30,
);
