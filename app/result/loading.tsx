/**
 * 재탐색 중 화면.
 *
 * 조건 태그를 누르면 후보를 다시 만드느라 1초 안팎이 걸린다(느릴 땐 더).
 * 아무 표시가 없으면 사용자는 눌린 건지 아닌지 모른다.
 */
export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-5 py-8 md:max-w-5xl md:px-8">
      <div className="animate-pulse space-y-4">
        <div className="h-4 w-24 rounded bg-neutral-200 dark:bg-neutral-800" />
        <div className="h-6 w-52 rounded bg-neutral-200 dark:bg-neutral-800" />
        <div className="h-64 rounded-2xl bg-neutral-200 dark:bg-neutral-800" />
        <div className="h-5 w-40 rounded bg-neutral-200 dark:bg-neutral-800" />
        <div className="space-y-2">
          <div className="h-14 rounded-xl bg-neutral-200 dark:bg-neutral-800" />
          <div className="h-14 rounded-xl bg-neutral-200 dark:bg-neutral-800" />
        </div>
      </div>
      <p className="mt-5 text-center text-[13px] text-neutral-500">길을 다시 찾는 중입니다…</p>
    </main>
  );
}
