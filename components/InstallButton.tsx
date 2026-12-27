'use client';

import { useRef, useSyncExternalStore } from 'react';
import { DownloadSimple, Export } from '@phosphor-icons/react/dist/ssr';

type InstallEvent = Event & { prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }> };
declare global {
  interface Window {
    __install?: InstallEvent | null;
  }
}

type Way = 'none' | 'prompt' | 'ios';

function wayNow(): Way {
  if (matchMedia('(display-mode: standalone)').matches) return 'none'; // 이미 앱으로 열었다
  if (window.__install) return 'prompt';
  const ua = navigator.userAgent;
  // 아이패드는 자기를 맥이라고 소개한다
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  // 카카오톡 같은 앱 안의 브라우저에는 "홈 화면에 추가"가 없다
  const inApp = /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\//i.test(ua);
  return ios && !inApp ? 'ios' : 'none';
}

const subscribe = (onChange: () => void) => {
  addEventListener('install-ready', onChange);
  return () => removeEventListener('install-ready', onChange);
};

export function InstallButton() {
  const way = useSyncExternalStore(subscribe, wayNow, () => 'none' as const);
  const guide = useRef<HTMLDialogElement>(null);
  if (way === 'none') return null;

  async function install() {
    if (way === 'ios') return guide.current?.showModal();
    const event = window.__install;
    if (!event) return;
    await event.prompt();
    // 한 번 쓴 알림은 다시 못 쓴다
    window.__install = null;
    dispatchEvent(new Event('install-ready'));
  }

  return (
    <>
      <button
        type="button"
        onClick={install}
        className="flex min-h-10 items-center gap-1.5 rounded-xl bg-tile px-3.5 text-[14px] font-medium transition duration-200 hover:bg-line active:scale-[0.98]"
      >
        <DownloadSimple size={17} aria-hidden />
        앱으로 추가
      </button>

      {way === 'ios' && (
        <dialog
          ref={guide}
          aria-labelledby="install-title"
          className="m-auto w-[calc(100%-40px)] max-w-sm rounded-2xl bg-paper p-6 text-ink backdrop:bg-black/50"
        >
          <h2 id="install-title" className="text-[19px] font-bold">
            홈 화면에 추가하기
          </h2>
          <p className="mt-2 text-[15px] leading-relaxed text-sub">
            아이폰은 직접 추가해야 합니다. 한 번만 하면 앱처럼 바로 열 수 있습니다.
          </p>
          <ol className="mt-4 list-decimal space-y-2.5 pl-5 text-[15px] leading-relaxed">
            <li>
              브라우저의 공유 버튼
              <Export size={18} className="mx-1 inline align-[-3px] text-accent" aria-hidden />을 누르세요. 안 보이면
              점 세 개 메뉴 안에 있습니다.
            </li>
            <li>목록을 내려 &lsquo;홈 화면에 추가&rsquo;를 누르세요.</li>
            <li>오른쪽 위의 &lsquo;추가&rsquo;를 누르세요.</li>
          </ol>
          <button
            type="button"
            onClick={() => guide.current?.close()}
            className="mt-6 w-full rounded-xl bg-accent py-3.5 text-[16px] font-semibold text-on-accent transition duration-200 hover:bg-accent-hover active:scale-[0.98]"
          >
            알겠어요
          </button>
        </dialog>
      )}
    </>
  );
}
