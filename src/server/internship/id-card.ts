import "server-only";
import { authenticatedDownloadUrl } from "@/server/cloudinary";
import { getIdCardBlob, type Registration } from "./queries";

/**
 * A registration's college ID card bytes, from Cloudinary (authenticated
 * download, bypassing the raw-PDF delivery block) or the database fallback.
 * Null when there is no card or it can't be fetched right now.
 */
export async function loadIdCard(reg: Registration): Promise<{ bytes: Buffer; type: string; filename: string } | null> {
  if (!reg.idCard) return null;
  const { url, filename, type } = reg.idCard;

  if (!url) {
    const blob = await getIdCardBlob(reg.id);
    return blob ? { bytes: blob, type, filename } : null;
  }

  const authUrl = authenticatedDownloadUrl(url);
  let res = await fetch(authUrl, { cache: "no-store" }).catch(() => null);
  if ((!res || !res.ok) && authUrl !== url) res = await fetch(url, { cache: "no-store" }).catch(() => null);
  // Cloudinary can answer an error page with 200; never hand that out as the file.
  if (!res || !res.ok || /text\/html/i.test(res.headers.get("content-type") ?? "")) {
    console.error(`ID card fetch failed (${res?.status ?? "network error"}) for ${reg.registrationNo}.`);
    return null;
  }
  return { bytes: Buffer.from(await res.arrayBuffer()), type: type || res.headers.get("content-type") || "", filename };
}
