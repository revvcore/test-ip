import https from "node:https";

const ECHO_TARGETS = [
  {
    name: "ipify",
    url: "https://api.ipify.org?format=json",
    parse(body) {
      const parsed = JSON.parse(body);
      return typeof parsed.ip === "string" ? parsed.ip.trim() : null;
    },
  },
  {
    name: "icanhazip",
    url: "https://ipv4.icanhazip.com",
    parse(body) {
      const ip = body.trim();
      return ip || null;
    },
  },
];

const IPV4 = /^(?:\d{1,3}\.){3}\d{1,3}$/;

function requestEcho(target, timeoutMs) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      target.url,
      {
        timeout: timeoutMs,
        headers: {
          Accept: "application/json, text/plain",
          "User-Agent": "test-ip/1.0",
        },
      },
      (res) => {
        const chunks = [];
        const socket = req.socket;
        const localAddress = socket?.localAddress ?? null;
        const localPort = socket?.localPort ?? null;
        const remoteAddress = socket?.remoteAddress ?? null;

        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => {
          const body = Buffer.concat(chunks).toString("utf8");
          let observedIp = null;
          let parseError = null;

          if (res.statusCode >= 200 && res.statusCode < 300) {
            try {
              observedIp = target.parse(body);
            } catch (error) {
              parseError = error instanceof Error ? error.message : "parse failed";
            }
          }

          resolve({
            name: target.name,
            url: target.url,
            statusCode: res.statusCode ?? 0,
            observedIp,
            localAddress,
            localPort,
            remoteAddress,
            parseError,
          });
        });
      },
    );

    req.on("timeout", () => {
      req.destroy(new Error(`timeout talking to ${target.name}`));
    });
    req.on("error", reject);
  });
}

export async function checkEgressIp({ timeoutMs = 8000 } = {}) {
  const settled = await Promise.allSettled(
    ECHO_TARGETS.map((target) => requestEcho(target, timeoutMs)),
  );

  const checks = settled.map((result, index) => {
    if (result.status === "fulfilled") return result.value;
    const target = ECHO_TARGETS[index];
    return {
      name: target.name,
      url: target.url,
      statusCode: 0,
      observedIp: null,
      localAddress: null,
      localPort: null,
      remoteAddress: null,
      error: result.reason instanceof Error ? result.reason.message : "request failed",
    };
  });

  const observed = checks
    .map((check) => check.observedIp)
    .filter((ip) => typeof ip === "string" && IPV4.test(ip));

  const outboundIp = observed[0] ?? null;
  const verified = observed.length >= 2 && observed.every((ip) => ip === outboundIp);
  const localAddress = checks.find((check) => check.localAddress)?.localAddress ?? null;

  return {
    outboundIp,
    localAddress,
    verified,
    checks,
  };
}
