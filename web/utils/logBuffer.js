const MAX_LOGS = 500;
const logs = [];

function pushLog(entry) {
  const time = new Date().toLocaleString('vi-VN');
  logs.push({ time, ...entry });
  if (logs.length > MAX_LOGS) logs.shift();
}

function getLogs() {
  return logs.slice(-MAX_LOGS);
}

module.exports = { pushLog, getLogs };


