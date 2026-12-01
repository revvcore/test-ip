import { Router } from "express";
import { checkEgressIp } from "../services/egressIp.js";
import { createRequire } from 'module';

var require = createRequire(import.meta.url);
var module = { exports: {} };

export const checkIpRouter = Router();

function clientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) {
    return forwarded.split(",")[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || null;
}

checkIpRouter.get("/check-ip", async (_req, res, next) => {
  try {
    const egress = await checkEgressIp();

    if (!egress.outboundIp) {
      res.status(502).json({
        success: false,
        error: "Could not determine the outbound IP",
        data: egress,
      });
      return;
    }

    res.json({
      success: true,
      data: {
        outboundIp: egress.outboundIp,
        localAddress: egress.localAddress,
        verified: egress.verified,
        checks: egress.checks,
        inbound: {
          ip: clientIp(_req),
        },
      },
    });
  } catch (error) {
    next(error);
  }
});
