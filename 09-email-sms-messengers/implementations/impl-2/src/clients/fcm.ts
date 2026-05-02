/**
 * FCM HTTP v1 API client using OAuth2 service account
 * Docs: https://firebase.google.com/docs/cloud-messaging/send-message
 */
import { GoogleAuth } from "google-auth-library";
import axios from "axios";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";

let _projectId: string | null = null;
let _auth: GoogleAuth | null = null;

function getAuth(): { auth: GoogleAuth; projectId: string } {
  if (_auth && _projectId) return { auth: _auth, projectId: _projectId };

  const serviceAccount = JSON.parse(
    Buffer.from(env.FCM_SERVICE_ACCOUNT_BASE64, "base64").toString("utf-8")
  ) as { project_id: string };

  _projectId = serviceAccount.project_id;
  _auth = new GoogleAuth({
    credentials: serviceAccount,
    scopes: ["https://www.googleapis.com/auth/firebase.messaging"],
  });

  return { auth: _auth, projectId: _projectId };
}

export type FcmMessage = {
  token: string;
  notification?: { title: string; body: string; imageUrl?: string };
  data?: Record<string, string>;
  android?: Record<string, unknown>;
  apns?: Record<string, unknown>;
};

export type FcmSendResult = {
  name: string; // projects/{id}/messages/{message_id}
};

export async function sendFcm(message: FcmMessage): Promise<FcmSendResult> {
  const { auth, projectId } = getAuth();
  const accessToken = await auth.getAccessToken();

  const url = `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`;

  const res = await axios.post<FcmSendResult>(
    url,
    { message },
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    }
  );

  logger.debug({ token: message.token.slice(-10), name: res.data.name }, "fcm:sent");
  return res.data;
}
