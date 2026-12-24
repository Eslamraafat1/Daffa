import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useMemo, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { Easing, interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";
import { LangToggle } from "@/features/toggles";
import { feel } from "@/lib/feel";
import { useI18n } from "@/lib/i18n";
import { prefs } from "@/lib/prefs";
import { Icon, type IconName } from "@/ui/icon";
import { Helm } from "@/ui/mark";
import { Btn, Tap } from "@/ui/press";
import { T } from "@/ui/text";
import { Field } from "@/ui/theme";

const INK = ["#11153A", "#FFFFFF", "#11153A"], PAPER = ["#FFABC4", "#2536D9", "#FFD43B"];
/** One road for all three pages. The parcel and the drawing both read it. */
const road = (x: number, h: number) => { "worklet"; return h * (0.6 + 0.2 * Math.sin(x * 2.5 + 0.4) - 0.1 * Math.cos(x * 5.2)); };

export default function Onboarding() {
  const { t, dir, rtl } = useI18n(), { width: W, height: H } = useWindowDimensions(), at = useSafeAreaInsets(), still = useReducedMotion(), [page, setPage] = useState(0), p = useSharedValue(0), from = useSharedValue(0), scene = Math.min(360, H * 0.42);
  const pages: { who: string; title: string; body: string; icon: IconName | "helm" }[] = [
    { who: t("التاجر", "Merchant"), title: t("أنت تبيع.\nالباقي طريقنا.", "You sell.\nThe road is ours."), body: t("اكتب العنوان، شاهد السعر، واقطع البوليصة. السائق يأتي إلى بابك.", "Type the address, see the price, tear the waybill. A driver comes to your door."), icon: "store" },
    { who: t("دفّة", "Daffa"), title: t("دفّة تختار\nالسائق الأنسب.", "Daffa finds\nthe right driver."), body: t("الأقرب، والأنسب لحمولتك، والذي يمر من هناك أصلًا. وتتابعه لحظة بلحظة.", "The closest one, with room for the load, already heading that way. You follow it live."), icon: "helm" },
    { who: t("السائق", "Driver"), title: t("سيارتك جاهزة.\nوالشغل ينتظرك.", "Your car is ready.\nSo is your work."), body: t("تعرف أجرك قبل أن تقبل، وتعمل في الوقت الذي يناسبك.", "Know what you earn before you accept. Work the hours that suit you."), icon: "home" },
  ];
  const go = (n: number) => { feel.notch(); setPage(n); p.set(still ? n : withTiming(n, { duration: 620, easing: Easing.bezier(0.65, 0, 0.2, 1) })); };
  const pan = Gesture.Pan().activeOffsetX([-12, 12]).onStart(() => { from.set(p.get()); }).onUpdate((e) => { p.set(Math.min(2.12, Math.max(-0.12, from.get() - (e.translationX * dir) / W))); })
    .onEnd((e) => { const v = (-e.velocityX * dir) / W, n = Math.min(2, Math.max(0, Math.round(p.get() + v * 0.25))); p.set(withSpring(n, { damping: 20, stiffness: 140 })); if (n !== page) { scheduleOnRN(setPage, n); scheduleOnRN(feel.notch); } });
  const d = useMemo(() => { let s = ""; for (let i = 0; i <= 90; i++) { const x = -0.5 + (i / 90) * 4; s += `${i ? "L" : "M"}${((rtl ? 3.5 - (x + 0.5) - 0 + 0.5 : x + 0.5) * W).toFixed(1)} ${road(x, scene).toFixed(1)}`; } return s; }, [W, scene, rtl]);
  const paper = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(p.get(), [0, 1, 2], PAPER) }));
  /* The scene is four screens wide with half a screen spare on each side; page 0 starts at its leading end. */
  const pull = useAnimatedStyle(() => ({ transform: [{ translateX: rtl ? -3 * W + W * 0.5 + p.get() * W : -W * 0.5 - p.get() * W }] }));
  const parcel = useAnimatedStyle(() => { const x = p.get() + 0.5, y = road(x, scene), s = road(x + 0.02, scene) - y; return { transform: [{ translateX: W / 2 - 34 }, { translateY: y - 62 }, { rotate: `${dir * Math.atan2(s, W * 0.02) * 40}deg` }] }; });
  const open = (to: "/sign-in" | "/sign-up" | "/track") => { prefs.set({ onboarded: true }); router.push(to); };
  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[{ flex: 1, overflow: "hidden" }, paper]}>
        <StatusBar style={page === 1 ? "light" : "dark"} />
        <Field copy={page === 0 ? "pink" : page === 1 ? "carbon" : "yellow"} style={{ flex: 1, backgroundColor: "transparent", paddingTop: at.top + 8, paddingBottom: at.bottom + 16 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20 }}><LangToggle /><Tap onPress={() => open("/sign-in")} style={{ minHeight: 44, justifyContent: "center" }}><T weight="mid">{t("لدي حساب", "I have an account")}</T></Tap></View>
          <View style={{ height: scene }} aria-hidden>
            <Animated.View style={[{ position: "absolute", left: 0, top: 0, width: W * 4, height: scene }, pull]}>
              <Svg width={W * 4} height={scene}><Path d={d} stroke="#11153A" strokeOpacity={0.18} strokeWidth={26} fill="none" strokeLinecap="round" /><Path d={d} stroke={INK[page]} strokeWidth={5} fill="none" strokeLinecap="round" strokeDasharray="1 14" /></Svg>
              {pages.map((g, i) => { const x = (rtl ? 3 - i : i + 1) * W, y = road(i + 0.5, scene); return <View key={i} style={{ position: "absolute", left: x + (rtl ? -W * 0.4 : W * 0.12), top: y - 152, width: 96, height: 96, borderRadius: 3, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" }}>{g.icon === "helm" ? <Helm size={70} color="#2536D9" /> : <Icon name={g.icon} size={58} color="#11153A" weight={1.5} />}</View>; })}
            </Animated.View>
            <Animated.View style={[{ position: "absolute", left: 0, top: 0, width: 68, height: 68, borderRadius: 3, backgroundColor: "#11153A", alignItems: "center", justifyContent: "center" }, parcel]}><Icon name="parcel" size={46} color="#FFFFFF" weight={1.6} /></Animated.View>
          </View>
          <View style={{ flex: 1, paddingHorizontal: 20, justifyContent: "flex-end", gap: 10 }} accessibilityLiveRegion="polite">
            <T weight="bold" tone="inkMuted">{pages[page]!.who}</T><T kind="hero" size={H < 700 ? 31 : 37}>{pages[page]!.title}</T><T size={16.5} style={{ minHeight: 76 }}>{pages[page]!.body}</T>
          </View>
          <View style={{ paddingHorizontal: 20, gap: 10, marginTop: 14 }}>
            <View style={st.dots} accessible accessibilityLabel={t(`صفحة ${page + 1} من 3`, `Page ${page + 1} of 3`)}>{[0, 1, 2].map((i) => <View key={i} style={{ height: 5, flex: i === page ? 3 : 1, backgroundColor: INK[page], opacity: i === page ? 1 : 0.3 }} />)}</View>
            <Btn label={page < 2 ? t("التالي", "Next") : t("أنشئ حسابك", "Create your account")} onPress={() => (page < 2 ? go(page + 1) : open("/sign-up"))} />
            <Btn kind="bare" label={t("أتتبّع شحنة فقط", "I'm only tracking a parcel")} onPress={() => open("/track")} />
          </View>
        </Field>
      </Animated.View>
    </GestureDetector>
  );
}
const st = StyleSheet.create({ dots: { flexDirection: "row", gap: 6 } });
