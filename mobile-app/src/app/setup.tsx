import { useMutation } from "@tanstack/react-query";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { merchantSignup, normalizePhone, type Me } from "@/contract";
import { brand } from "@/contract/brand";
import { CountryPick } from "@/features/country";
import { RolePick, type Side } from "@/features/role-pick";
import { homeOf, leave } from "@/features/session";
import { api } from "@/lib/api";
import { useMe, type Country } from "@/lib/data";
import { errorText } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { queryClient } from "@/lib/query";
import { Cell, Form } from "@/ui/form";
import { Btn } from "@/ui/press";
import { Screen } from "@/ui/screen";
import { T } from "@/ui/text";
/** The one step between an account and a working store. Drivers continue to their application. */
export default function Setup() {
  const { side: s } = useLocalSearchParams<{ side?: Side }>(), { t } = useI18n(), { data: me } = useMe(), [side, setSide] = useState<Side>(s ?? "merchant"), [name, setName] = useState(""), [store, setStore] = useState(""), [country, setCountry] = useState<Country["code"]>(brand.homeCountry), [phone, setPhone] = useState(""), [bad, setBad] = useState<Record<string, string>>({});
  const viaPhone = !!me?.email.endsWith(`@phone.${brand.domain}`), tel = phone || me?.phone || "";
  const save = useMutation({ mutationFn: async () => { if (viaPhone) await api("PATCH", "/me", { body: { name: name.trim() } }); return api<Me>("POST", "/me/merchant", { body: merchantSignup.parse({ storeName: store, country, phone: tel }) }); }, onSuccess: (m) => { queryClient.setQueryData(["me"], m); router.replace("/merchant"); } });
  if (me === null) return <Redirect href="/" />;
  if (me && homeOf(me) !== "/setup") return <Redirect href="/" />;
  const submit = () => { const e: Record<string, string> = {}; if (viaPhone && name.trim().length < 2) e.name = t("اكتب اسمك.", "Enter your name."); if (store.trim().length < 2) e.store = t("اكتب اسم المتجر.", "Enter the store name."); if (!normalizePhone(tel, country)) e.phone = t("رقم غير صحيح لهذه الدولة.", "Not a valid number for this country."); setBad(e); if (!Object.keys(e).length) save.mutate(); };
  return (
    <Screen copy={side === "merchant" ? "pink" : "yellow"} back={false} title={side === "merchant" ? t("افتح متجرك", "Open your store") : t("انضم سائقًا", "Join as a driver")} head={<T size={17}>{side === "merchant" ? t("دقيقة واحدة، ثم تشحن أول طلب.", "One minute, then ship your first order.") : t("بياناتك ومركبتك، ثم أربعة مستندات.", "You and your vehicle, then four documents.")}</T>}>
      <RolePick value={side} onChange={setSide} />
      {side === "merchant" ? <>
        <Form>
          {viaPhone ? <Cell label={t("اسمك", "Your name")} value={name} onChangeText={setName} error={bad.name} autoComplete="name" /> : null}
          <Cell label={t("اسم المتجر", "Store name")} value={store} onChangeText={setStore} error={bad.store} autoComplete="organization" />
          <CountryPick value={country} onChange={setCountry} /><Cell label={t("هاتف المتجر", "Store phone")} value={tel} onChangeText={setPhone} error={bad.phone} ltr keyboardType="phone-pad" autoComplete="tel" />
        </Form>
        {save.error ? <T tone="bad" weight="mid">{errorText(save.error)}</T> : null}
        <Btn label={t("افتح المتجر", "Open the store")} busy={save.isPending} onPress={submit} />
      </> : <Btn label={t("ابدأ الطلب", "Start the application")} onPress={() => router.push("/driver/apply")} />}
      <Btn kind="bare" label={t("اخرج من الحساب", "Sign out")} onPress={() => void leave()} />
    </Screen>
  );
}
