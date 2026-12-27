module.exports = require("../lib/bridge")(
  require("../netlify/functions/csp-report").handler,
  0,
);
