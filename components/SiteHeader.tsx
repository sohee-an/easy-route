import Link from 'next/link';
import { InstallButton } from './InstallButton';
import { Signpost } from '@phosphor-icons/react/dist/ssr';

export function SiteHeader() {
  return (
    <header className="mx-auto flex h-16 w-full max-w-md items-center justify-between px-5 md:max-w-5xl md:px-8">
      <Link href="/" className="flex items-center gap-2 text-[17px] font-bold tracking-tight">
        <Signpost size={22} weight="fill" className="text-accent" aria-hidden />
        쉬운 길
      </Link>
      <div className="flex items-center gap-1">
        <Link
          href="/practice"
          className="flex min-h-10 items-center rounded-xl px-3 text-[15px] font-medium transition-colors duration-200 hover:bg-tile"
        >
          연습 코스
        </Link>
        <InstallButton />
      </div>
    </header>
  );
}
