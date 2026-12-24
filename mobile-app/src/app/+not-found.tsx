import { router } from "expo-router";
import { useI18n } from "@/lib/i18n";
import { Btn } from "@/ui/press";
import { Screen } from "@/ui/screen";
import { T } from "@/ui/text";
export default function NotFound() { const { t } = useI18n(); return <Screen copy="carbon" title="" head={<T kind="hero">{t("هذا الطريق مسدود", "This road ends here")}</T>}><T>{t("الصفحة التي تبحث عنها غير موجودة.", "The page you're looking for doesn't exist.")}</T><Btn label={t("ارجع للبداية", "Back to the start")} onPress={() => router.replace("/")} /></Screen>; }
