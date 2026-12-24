import type { Href } from "expo-router";
import type { ReactElement } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import type { OrderDTO, OrderStatus } from "@/contract";
import { useOrders } from "@/lib/data";
import { Loader } from "@/ui/mark";
import { Perf } from "@/ui/perf";
import { Empty, State } from "@/ui/screen";
import { copyColor, useTheme } from "@/ui/theme";
import { SyncStrip } from "./sync-strip";
import { OrderStub } from "./waybill";
/** An endless list of waybill stubs under a coloured head. */
export function OrderFeed({ status, q, head, href, empty, bottom = 32 }: { status?: OrderStatus | "open"; q?: string; head: ReactElement; href: (o: OrderDTO) => Href; empty: { title: string; body: string; action?: ReactElement }; bottom?: number }) {
  const theme = useTheme(), { c } = theme, list = useOrders({ status, q }), rows = list.data?.pages.flatMap((p) => p.items) ?? [];
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {head}<Perf color={copyColor(theme, theme.lead)} /><SyncStrip />
      <FlatList data={rows} keyExtractor={(o) => o.id} renderItem={({ item }) => <OrderStub o={item} href={href(item)} />} contentContainerStyle={{ padding: 20, paddingTop: 14, gap: 12, paddingBottom: bottom }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={list.isRefetching && !list.isFetchingNextPage && !list.isPending} onRefresh={() => void list.refetch()} tintColor={c.carbon} colors={[c.carbon]} />}
        onEndReachedThreshold={0.6} onEndReached={() => { if (list.hasNextPage && !list.isFetchingNextPage) void list.fetchNextPage(); }}
        ListEmptyComponent={<State q={list}><Empty {...empty} /></State>} ListFooterComponent={list.isFetchingNextPage ? <View style={{ padding: 16 }}><Loader /></View> : undefined} />
    </View>
  );
}
