"use client";

import { useCallback, type UIEventHandler } from "react";

const SCROLL_END_THRESHOLD_PX = 48;

export function usePopoverLoadMore(
  hasMore: boolean,
  isLoadingMore: boolean,
  loadMore: () => void,
): UIEventHandler<HTMLElement> {
  return useCallback(
    (event) => {
      if (!hasMore || isLoadingMore) {
        return;
      }
      const element = event.currentTarget;
      const remaining =
        element.scrollHeight - element.scrollTop - element.clientHeight;
      if (remaining <= SCROLL_END_THRESHOLD_PX) {
        loadMore();
      }
    },
    [hasMore, isLoadingMore, loadMore],
  );
}