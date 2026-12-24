import { useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { View } from "react-native";
import { SITE_URL } from "@/lib/config";
import { useI18n } from "@/lib/i18n";
import { Btn } from "@/ui/press";
import { Screen } from "@/ui/screen";
import { T } from "@/ui/text";
type Point = [title: [string, string], body: [string, string]];
const PRIVACY: Point[] = [
  [["موقعك", "Your location"], ["للسائق فقط، من لحظة بدء الوردية حتى إنهائها. نستخدمه لاختيار الطلبات القريبة ولعرض الطرد للتاجر والمستلم. خارج الوردية لا نقرأه أبدًا.", "Drivers only, from the moment a shift starts until it ends. It finds nearby orders and shows the parcel to the merchant and recipient. Outside a shift we never read it."]],
  [["الكاميرا والصور", "Camera and photos"], ["لمسح البوليصة، ولصورة التسليم، ولمستندات السائق. نحذف بيانات الموقع من الصورة قبل حفظها.", "To scan waybills, take the delivery photo and capture a driver's documents. Location data is removed from a photo before it is stored."]],
  [["ما نحفظه", "What we keep"], ["اسمك وهاتفك وبريدك وعناوين الشحن وحركة المال. من رقم هوية السائق نحفظ آخر أربعة أرقام فقط.", "Your name, phone, email, shipping addresses and money records. Of a driver's ID number we keep only the last four digits."]],
  [["ما لا نفعله", "What we don't do"], ["لا إعلانات، ولا تتبّع بين التطبيقات، ولا بيع لبياناتك.", "No ads, no tracking across apps, no selling your data."]],
  [["المستلم", "Recipients"], ["صفحة التتبع تعرض المنطقة لا العنوان، ولا تعرض اسمًا ولا هاتفًا.", "The tracking page shows an area, not an address, and never a name or phone number."]],
  [["الحذف", "Deletion"], ["تحذف حسابك من شاشة «حسابي» في أي وقت. تبقى سجلات المال بلا اسمك لأن القانون يلزمنا بها.", "Delete your account from My account at any time. Money records stay without your name because the law requires them."]],
];
const TERMS: Point[] = [
  [["دور دفّة", "What Daffa does"], ["نربط التجار بسائقين مستقلين يعملون بمركباتهم، ونتابع الطرد والمال حتى نهايتهما.", "We connect merchants with independent drivers using their own vehicles, and follow the parcel and the money to the end."]],
  [["السعر", "Price"], ["يظهر كاملًا بالضريبة قبل أن تؤكد البوليصة، ولا يتغير بعدها.", "It's shown in full, tax included, before you confirm a waybill, and doesn't change afterwards."]],
  [["الدفع عند الاستلام", "Cash on delivery"], ["المبلغ المحصَّل ملك التاجر. يسجَّل على السائق حتى يسلّمه، ثم يُضاف إلى محفظة التاجر بعد خصم أجرة الشحن.", "Collected cash belongs to the merchant. It's recorded against the driver until handed over, then added to the merchant's wallet less the shipping fee."]],
  [["السائق", "Drivers"], ["ترى أجرك قبل أن تقبل. لك أن ترفض أي عرض، وأن تنهي ورديتك متى شئت.", "You see your pay before accepting. You may decline any offer and end your shift whenever you like."]],
  [["الممنوعات", "Not allowed"], ["لا نشحن المواد الخطرة أو الممنوعة قانونًا. للسائق أن يرفض طردًا يشك فيه.", "We don't carry dangerous or illegal goods. A driver may refuse a parcel they have doubts about."]],
];
export default function Legal() {
  const { doc } = useLocalSearchParams<{ doc: string }>(), { t, lang } = useI18n(), terms = doc === "terms";
  return (
    <Screen copy="carbon" title={terms ? t("الشروط", "Terms") : t("الخصوصية", "Privacy")} head={<T kind="title">{terms ? t("الاتفاق باختصار", "The agreement in short") : t("بياناتك باختصار", "Your data in short")}</T>}>
      {(terms ? TERMS : PRIVACY).map(([a, b]) => <View key={a[1]} style={{ gap: 2 }}><T kind="head" accessibilityRole="header">{t(...a)}</T><T>{t(...b)}</T></View>)}
      <Btn kind="line" label={terms ? t("اقرأ الشروط كاملة", "Read the full terms") : t("اقرأ السياسة كاملة", "Read the full policy")} onPress={() => void WebBrowser.openBrowserAsync(`${SITE_URL}/${lang}/${terms ? "terms" : "privacy"}`)} />
    </Screen>
  );
}
