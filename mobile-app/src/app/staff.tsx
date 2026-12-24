import * as WebBrowser from "expo-web-browser";
import { leave } from "@/features/session";
import { useMe } from "@/lib/data";
import { SITE_URL } from "@/lib/config";
import { useI18n } from "@/lib/i18n";
import { Btn } from "@/ui/press";
import { Screen } from "@/ui/screen";
import { T } from "@/ui/text";
/** Dispatch, finance and admin work on a large screen. The app says so instead of showing an empty shell. */
export default function Staff() {
  const { t, lang } = useI18n(), { data: me } = useMe();
  return <Screen copy="carbon" back={false} title={me?.name ?? ""} head={<T kind="title">{t("غرفة العمليات على الويب", "The control room is on the web")}</T>}><T size={17}>{t("هذا التطبيق للتجار والسائقين. حسابك حساب إدارة، ومكانه لوحة التحكم.", "This app is for merchants and drivers. Yours is a staff account, and it lives in the dashboard.")}</T><Btn label={t("افتح لوحة التحكم", "Open the dashboard")} onPress={() => void WebBrowser.openBrowserAsync(`${SITE_URL}/${lang}/ops`)} /><Btn kind="line" label={t("اخرج من الحساب", "Sign out")} onPress={() => void leave()} /></Screen>;
}
