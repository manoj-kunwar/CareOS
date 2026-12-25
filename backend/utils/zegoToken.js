/**
 * ZEGOCLOUD "Token04" generator for Node.js.
 *
 * Adapted from ZEGOCLOUD's official server assistant sample:
 * https://github.com/ZEGOCLOUD/zego_server_assistant (token/nodejs/server/zegoServerAssistant.js)
 *
 * Changes from the upstream sample: ESM module, no console output, uses
 * cryptographically secure randomness for the nonce and IV, and throws a
 * normal Error instead of a plain object.
 *
 * Tokens are signed only on the server so ZEGO_SERVER_SECRET never reaches a browser.
 */
import { createCipheriv, randomBytes, randomInt } from "crypto";

const makeNonce = () => randomInt(-2147483648, 2147483647);

const makeRandomIv = () => randomBytes(8).toString("hex"); // 16 ASCII characters

const algorithmFor = (key) => {
  switch (key.length) {
    case 16:
      return "aes-128-cbc";
    case 24:
      return "aes-192-cbc";
    case 32:
      return "aes-256-cbc";
    default:
      throw new Error("Invalid key length: " + key.length);
  }
};

/**
 * @param {number} appId  ZEGO AppID
 * @param {string} userId ZEGO user ID
 * @param {string} secret ZEGO server secret (32 bytes)
 * @param {number} effectiveTimeInSeconds token lifetime
 * @param {string} [payload] JSON string, e.g. { room_id, privilege }
 * @returns {string} token starting with "04"
 */
export const generateToken04 = (appId, userId, secret, effectiveTimeInSeconds, payload = "") => {
  if (!appId || typeof appId !== "number") throw new Error("appID invalid");
  if (!userId || typeof userId !== "string") throw new Error("userId invalid");
  if (!secret || typeof secret !== "string" || secret.length !== 32) {
    throw new Error("secret must be a 32 byte string");
  }
  if (!effectiveTimeInSeconds || typeof effectiveTimeInSeconds !== "number") {
    throw new Error("effectiveTimeInSeconds invalid");
  }

  const createTime = Math.floor(Date.now() / 1000);
  const tokenInfo = {
    app_id: appId,
    user_id: userId,
    nonce: makeNonce(),
    ctime: createTime,
    expire: createTime + effectiveTimeInSeconds,
    payload: payload || "",
  };

  const iv = makeRandomIv();
  const cipher = createCipheriv(algorithmFor(Buffer.from(secret)), Buffer.from(secret), iv);
  cipher.setAutoPadding(true);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(tokenInfo), "utf8"), cipher.final()]);

  const header = Buffer.alloc(8 + 2 + 2);
  header.writeBigInt64BE(BigInt(tokenInfo.expire), 0);
  header.writeUInt16BE(iv.length, 8);
  header.writeUInt16BE(encrypted.length, 10);

  return "04" + Buffer.concat([header, Buffer.from(iv), encrypted]).toString("base64");
};
