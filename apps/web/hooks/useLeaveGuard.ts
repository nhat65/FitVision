"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Chặn rời trang khi buổi tập chưa được lưu.
 *
 * Bao gồm 3 kiểu rời trang:
 * - Đóng tab / tải lại / nhập URL khác → hộp thoại mặc định của trình duyệt
 *   (`beforeunload`, không tuỳ biến được nội dung).
 * - Bấm link nội bộ (header, nút "Quay lại chương trình"...) → dialog của app.
 * - Bấm Back/Forward của trình duyệt → dialog của app (dùng một entry
 *   `history` làm chốt canh).
 *
 * Người dùng xác nhận rời thì hàm `confirmLeave` điều hướng thật; chọn ở lại
 * thì mọi thứ giữ nguyên, buổi tập tiếp tục.
 */
export function useLeaveGuard({ enabled }: { enabled: boolean }) {
  const [open, setOpen] = useState(false);
  const enabledRef = useRef(enabled);
  const bypassRef = useRef(false);
  const pendingHrefRef = useRef<string | null>(null);
  const pendingBackRef = useRef(false);

  useEffect(() => {
    enabledRef.current = enabled;
    if (!enabled) {
      setOpen(false);
      pendingHrefRef.current = null;
      pendingBackRef.current = false;
    }
  }, [enabled]);

  // Đóng tab, F5, nhập URL mới: trình duyệt tự hiện hộp thoại "rời trang?".
  useEffect(() => {
    if (!enabled) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (bypassRef.current) return;
      event.preventDefault();
      // Safari cũ cần gán returnValue.
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [enabled]);

  // Link nội bộ: chặn điều hướng của Next, hỏi trước.
  useEffect(() => {
    if (!enabled) return;

    const handleClick = (event: MouseEvent) => {
      if (bypassRef.current || event.defaultPrevented) return;
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as Element | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) {
        return;
      }

      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;

      const current = window.location;
      // Cùng trang (kể cả chỉ đổi #hash) thì không phải rời buổi tập.
      if (url.pathname === current.pathname && url.search === current.search) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      pendingBackRef.current = false;
      pendingHrefRef.current = `${url.pathname}${url.search}${url.hash}`;
      setOpen(true);
    };

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [enabled]);

  // Back/Forward: chèn một entry trùng URL hiện tại làm chốt canh. Khi người
  // dùng bấm Back, entry đó bị rời → ta đẩy lại chốt và hỏi trước.
  useEffect(() => {
    if (!enabled) return;

    // Giữ URL của buổi tập: khi bấm Back, trình duyệt đổi URL trước khi
    // `popstate` chạy, nên phải đẩy lại đúng URL này mới không mất trạng thái.
    const guardUrl = window.location.href;

    const pushSentinel = () => {
      window.history.pushState(
        { ...(window.history.state || {}), __fitvisionLeaveGuard: true },
        "",
        guardUrl,
      );
    };
    pushSentinel();

    const handlePopState = () => {
      if (bypassRef.current) return;
      pushSentinel();
      pendingBackRef.current = true;
      pendingHrefRef.current = null;
      setOpen(true);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [enabled]);

  /** Người dùng xác nhận rời buổi tập. */
  const confirmLeave = useCallback(() => {
    bypassRef.current = true;
    setOpen(false);

    if (pendingBackRef.current) {
      pendingBackRef.current = false;
      pendingHrefRef.current = null;
      // Bỏ qua entry chốt canh và entry hiện tại để về đúng trang trước.
      window.history.go(-2);
      return;
    }

    const href = pendingHrefRef.current;
    pendingHrefRef.current = null;
    if (href) window.location.href = href;
  }, []);

  /** Người dùng chọn ở lại (hoặc đóng dialog). */
  const stay = useCallback(() => {
    pendingBackRef.current = false;
    pendingHrefRef.current = null;
    setOpen(false);
  }, []);

  /** Tắt canh gác cho lần điều hướng hợp lệ (vd. hoàn tất ngày tập xong). */
  const disable = useCallback(() => {
    bypassRef.current = true;
  }, []);

  return {
    open,
    confirmLeave,
    stay,
    disable,
    handleOpenChange: (next: boolean) => {
      if (!next) stay();
    },
  };
}
