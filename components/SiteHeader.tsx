import Link from 'next/link';
import { Signpost } from '@phosphor-icons/react/dist/ssr';

export function SiteHeader() {
  return (
    <header className="mx-auto flex h-16 w-full max-w-md items-center px-5 md:max-w-5xl md:px-8">
      <Link href="/" className="flex items-center gap-2 text-[17px] font-bold tracking-tight">
        <Signpost size={22} weight="fill" className="text-accent" aria-hidden />
        쉬운 길
      </Link>
    </header>
  );
}
