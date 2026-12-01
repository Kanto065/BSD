import { cookies } from "next/headers";
import { LANG_COOKIE, asLang, type Lang } from "@/lib/i18n";

/** Language for the current request (server components only). */
export async function getLang(): Promise<Lang> {
  return asLang((await cookies()).get(LANG_COOKIE)?.value);
}
