/**
 * 크롬이 "설치할 수 있다"고 알리는 순간은 한 번뿐이고 화면이 준비되기 전에 올 수 있다.
 * 그래서 layout 이 이 코드를 먼저 실행해 붙잡아 둔다.
 */
export const CATCH_INSTALL = `addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__install=e;dispatchEvent(new Event('install-ready'))});addEventListener('appinstalled',function(){window.__install=null;dispatchEvent(new Event('install-ready'))});`;
