/**
 * LoggerUtil — Structured logging for GAppScript services.
 * Phase 1 stub. Usage: LoggerUtil.info("message"), LoggerUtil.error("message", errorObj)
 */
var LoggerUtil = (function () {
  var SERVICE_NAME = "engineering-os";

  function _format(level, message, data) {
    var entry = {
      timestamp: new Date().toISOString(),
      level: level,
      service: SERVICE_NAME,
      message: message
    };
    if (data) {
      entry.data = data;
    }
    return JSON.stringify(entry);
  }

  function info(message, data) {
    Logger.log(_format("INFO", message, data));
  }

  function warn(message, data) {
    Logger.log(_format("WARN", message, data));
  }

  function error(message, data) {
    Logger.log(_format("ERROR", message, data));
  }

  function debug(message, data) {
    Logger.log(_format("DEBUG", message, data));
  }

  return {
    info: info,
    warn: warn,
    error: error,
    debug: debug
  };
})();
