import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from "@tanstack/react-query";
import { isNotificationUnread, markNotificationRead } from "./notifications.catalog";
import { notificationsService } from "./notifications.service";
import type {
  NotificationListResponse,
  NotificationStatusFilter,
  PwaNotification,
} from "./notifications.schemas";

export const NOTIFICATION_PAGE_SIZE = 15;

export const notificationQueryKeys = {
  all: ["notifications"] as const,
  list: (status: NotificationStatusFilter = "all") =>
    ["notifications", "list", status] as const,
  unreadCount: ["notifications", "unread-count"] as const,
};

type NotificationPages = InfiniteData<NotificationListResponse, number>;

function isInfiniteList(value: unknown): value is NotificationPages {
  return Boolean(
    value &&
      typeof value === "object" &&
      Array.isArray((value as NotificationPages).pages) &&
      Array.isArray((value as NotificationPages).pageParams),
  );
}

function listQueries(queryClient: QueryClient) {
  return queryClient.getQueriesData<NotificationPages | PwaNotification[]>({
    queryKey: ["notifications", "list"],
  });
}

function patchLists(
  queryClient: QueryClient,
  updater: (items: PwaNotification[]) => PwaNotification[],
) {
  for (const [key, value] of listQueries(queryClient)) {
    if (isInfiniteList(value)) {
      queryClient.setQueryData<NotificationPages>(key, {
        ...value,
        pages: value.pages.map((page) => ({
          ...page,
          data: updater(page.data),
        })),
      });
      continue;
    }
    if (Array.isArray(value)) {
      queryClient.setQueryData(key, updater(value));
    }
  }
}

function setUnreadCount(queryClient: QueryClient, updater: (count: number) => number) {
  queryClient.setQueryData<number>(notificationQueryKeys.unreadCount, (current) =>
    Math.max(0, updater(current ?? 0)),
  );
}

function nextPageParam(lastPage: NotificationListResponse) {
  const current = lastPage.meta?.current_page ?? 1;
  const last = lastPage.meta?.last_page ?? current;
  if (lastPage.links?.next) return current + 1;
  if (current < last) return current + 1;
  return undefined;
}

export function useNotifications(status: NotificationStatusFilter = "all") {
  const query = useInfiniteQuery({
    queryKey: notificationQueryKeys.list(status),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      return notificationsService.list({
        status,
        page: pageParam,
        per_page: NOTIFICATION_PAGE_SIZE,
      });
    },
    getNextPageParam: nextPageParam,
    staleTime: 15_000,
  });

  return {
    ...query,
    notifications: query.data?.pages.flatMap((page) => page.data) ?? [],
  };
}

export function useNotificationUnreadCount() {
  return useQuery({
    queryKey: notificationQueryKeys.unreadCount,
    queryFn: async () => {
      const response = await notificationsService.unreadCount();
      return response.data?.unread_count ?? 0;
    },
    staleTime: 15_000,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (notificationId: string) => notificationsService.markRead(notificationId),
    onMutate: async (notificationId) => {
      await queryClient.cancelQueries({ queryKey: notificationQueryKeys.all });
      const snapshots = listQueries(queryClient);
      const unreadSnapshot = queryClient.getQueryData<number>(notificationQueryKeys.unreadCount);

      let didMarkUnread = false;
      patchLists(queryClient, (items) =>
        items.map((item) => {
          if (item.id !== notificationId) return item;
          if (isNotificationUnread(item)) didMarkUnread = true;
          return markNotificationRead(item);
        }),
      );

      if (didMarkUnread) setUnreadCount(queryClient, (count) => count - 1);

      const unreadQuery = queryClient.getQueryData<NotificationPages>(
        notificationQueryKeys.list("unread"),
      );
      if (isInfiniteList(unreadQuery)) {
        queryClient.setQueryData<NotificationPages>(notificationQueryKeys.list("unread"), {
          ...unreadQuery,
          pages: unreadQuery.pages.map((page) => ({
            ...page,
            data: page.data.filter((item) => item.id !== notificationId),
          })),
        });
      }

      return { snapshots, unreadSnapshot };
    },
    onError: (_error, _id, context) => {
      context?.snapshots.forEach(([key, data]) => queryClient.setQueryData(key, data));
      if (context?.unreadSnapshot !== undefined) {
        queryClient.setQueryData(notificationQueryKeys.unreadCount, context.unreadSnapshot);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: notificationQueryKeys.all });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => notificationsService.markAllRead(),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: notificationQueryKeys.all });
      const snapshots = listQueries(queryClient);
      const unreadSnapshot = queryClient.getQueryData<number>(notificationQueryKeys.unreadCount);

      patchLists(queryClient, (items) => items.map(markNotificationRead));
      queryClient.setQueryData<NotificationPages>(notificationQueryKeys.list("unread"), {
        pages: [
          {
            success: true,
            message: "",
            data: [],
            meta: { current_page: 1, per_page: NOTIFICATION_PAGE_SIZE, total: 0, last_page: 1 },
            links: { first: null, last: null, prev: null, next: null },
          },
        ],
        pageParams: [1],
      });
      setUnreadCount(queryClient, () => 0);

      return { snapshots, unreadSnapshot };
    },
    onError: (_error, _vars, context) => {
      context?.snapshots.forEach(([key, data]) => queryClient.setQueryData(key, data));
      if (context?.unreadSnapshot !== undefined) {
        queryClient.setQueryData(notificationQueryKeys.unreadCount, context.unreadSnapshot);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: notificationQueryKeys.all });
    },
  });
}

export function useDeleteNotification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (notificationId: string) => notificationsService.remove(notificationId),
    onMutate: async (notificationId) => {
      await queryClient.cancelQueries({ queryKey: notificationQueryKeys.all });
      const snapshots = listQueries(queryClient);
      const unreadSnapshot = queryClient.getQueryData<number>(notificationQueryKeys.unreadCount);

      let removedUnread = false;
      patchLists(queryClient, (items) =>
        items.filter((item) => {
          if (item.id !== notificationId) return true;
          if (isNotificationUnread(item)) removedUnread = true;
          return false;
        }),
      );
      if (removedUnread) setUnreadCount(queryClient, (count) => count - 1);

      return { snapshots, unreadSnapshot };
    },
    onError: (_error, _id, context) => {
      context?.snapshots.forEach(([key, data]) => queryClient.setQueryData(key, data));
      if (context?.unreadSnapshot !== undefined) {
        queryClient.setQueryData(notificationQueryKeys.unreadCount, context.unreadSnapshot);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: notificationQueryKeys.all });
    },
  });
}

export function useDeleteAllNotifications() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => notificationsService.removeAll(),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: notificationQueryKeys.all });
      const snapshots = listQueries(queryClient);
      const unreadSnapshot = queryClient.getQueryData<number>(notificationQueryKeys.unreadCount);

      patchLists(queryClient, () => []);
      setUnreadCount(queryClient, () => 0);

      return { snapshots, unreadSnapshot };
    },
    onError: (_error, _vars, context) => {
      context?.snapshots.forEach(([key, data]) => queryClient.setQueryData(key, data));
      if (context?.unreadSnapshot !== undefined) {
        queryClient.setQueryData(notificationQueryKeys.unreadCount, context.unreadSnapshot);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: notificationQueryKeys.all });
    },
  });
}
