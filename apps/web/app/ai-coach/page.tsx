import { redirect } from "next/navigation";

type LegacySearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

/**
 * `/ai-coach` là route cũ của trang buổi tập (nay là `/session`).
 * Giữ lại route này để link/bookmark cũ vẫn hoạt động, chuyển hướng
 * và bảo toàn toàn bộ query params: workout, day, dayOfWeek, mode...
 */
export default async function LegacyAiCoachRedirect({
  searchParams,
}: {
  searchParams: LegacySearchParams;
}) {
  const params = await searchParams;
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) {
      value.forEach((item) => query.append(key, item));
    } else if (value) {
      query.set(key, value);
    }
  }

  const queryString = query.toString();
  redirect(queryString ? `/session?${queryString}` : "/session");
}
