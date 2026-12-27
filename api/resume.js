module.exports = require("../lib/bridge")(
  require("../netlify/functions/resume").handler,
  0,
);
