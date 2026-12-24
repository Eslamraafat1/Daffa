import { getLocale } from "next-intl/server";
import { Lost } from "@/components/site/lost";
export default async function NotFound() { const ar = (await getLocale()) === "ar"; return <Lost title={ar ? "طرد ضائع" : "One lost parcel"} body={ar ? "هذه الصفحة غير موجودة أو انتقلت. اختر شارعًا، أو تتبّع شحنة." : "This page doesn't exist, or it moved. Pick a street, or track a parcel."} />; }
