/**
 * 면책 안내.
 *
 * 운전과 관련된 서비스라 "카카오 경로 중에서 골라준다"는 범위를 분명히 해둔다.
 * 겁주는 벽을 세우자는 게 아니라, 우리가 무엇을 계산했고 무엇을 안 했는지
 * 정확히 적는 것이 목적이다.
 */
export function Disclaimer({ compact }: { compact?: boolean } = {}) {
  return (
    <section className="mt-10 border-t border-neutral-200 pt-5 text-[12px] leading-relaxed text-neutral-400 dark:border-neutral-800">
      <p className="font-medium text-neutral-500">운전 중에는 조작하지 마세요. 출발 전에 확인하세요.</p>
      <ul className="mt-2 space-y-1">
        <li>
          난이도는 카카오 길찾기의 안내 지점 종류와 간격으로 계산한 <strong className="font-medium">추정치</strong>입니다.
          실제 주행 느낌과 다를 수 있습니다.
        </li>
        <li>공사·사고·신호 변경 같은 실시간 상황과 차로 수, 비보호 좌회전 여부는 반영되지 않습니다.</li>
        <li>경로 안내는 카카오맵이 담당하며, 최종 판단과 안전에 대한 책임은 운전자에게 있습니다.</li>
        {!compact && (
          <li>
            출발지·도착지와 현위치는 경로 계산을 위해 카카오 API로 전달되며, 이 서비스의 서버에 저장하지 않습니다.
          </li>
        )}
      </ul>
    </section>
  );
}
