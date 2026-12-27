import { roundaboutClockOf } from './score';

/** 그 지점에서 어떻게 하는지. text 가 비면 알려줄 게 없다는 뜻이다. */
export type How = { kind: string; text: string };

/**
 * 법으로 정해진 것은 근거를 적어둔다. 문구를 바꿀 때 뜻이 달라지지 않게 할 것.
 *   회전교차로  도로교통법 제25조의2 (돌고 있는 차에 양보)
 *   비보호 좌회전  직진 초록불에만, 맞은편 차를 방해하지 않게 (시행규칙 별표 2)
 *   빨간불 우회전  멈춘 뒤에 (시행규칙 별표 2)
 *   깜빡이  30m 전, 고속도로는 100m 전 (시행령 별표 2)
 *   고속도로 후진·유턴 금지  도로교통법 제62조
 * 합류와 출구 요령은 법이 아니라 일반적인 운전 요령이다.
 */
const HOW = {
  uturn: '맨 왼쪽 차로에서 기다립니다. 표지판 아래에 "좌회전 시"나 "보행신호 시"가 적혀 있으면 그 신호에만 돌 수 있습니다.',
  roundabout: '안에서 돌고 있는 차가 먼저입니다. 천천히 다가가 틈이 나면 들어가고, 나갈 때는 오른쪽 깜빡이를 켭니다.',
  merge: '합류하는 차로에서 옆 차들과 속도를 맞춥니다. 깜빡이를 켜고 거울과 옆을 확인한 뒤 들어갑니다. 끝에서 급히 멈추지 않게 미리 틈을 봐두세요.',
  exit: '나가는 차로로 먼저 옮기고, 속도는 그 차로에 들어가서 줄입니다. 지나쳤다면 멈추거나 후진하지 말고 다음 출구로 나갑니다.',
  left: '미리 왼쪽 차로로 옮깁니다. "비보호" 표지가 있으면 초록불일 때 맞은편 차를 먼저 보내고 돕니다. 빨간불에는 돌 수 없습니다.',
  right: '오른쪽 끝 차로에서 천천히 돕니다. 앞 신호가 빨간불이면 일단 멈추고, 건너는 사람이 없는지 확인한 뒤 돕니다.',
  ramp: '바닥 화살표와 표지판을 보고 올라가거나 내려가는 차로로 미리 옮깁니다.',
  beside: '고가나 지하차도로 들어가지 않는 옆 차로로 미리 옮깁니다.',
  toLeft: '깜빡이를 먼저 켜고, 거울과 옆을 확인한 뒤 왼쪽 차로로 한 칸씩 옮깁니다.',
  toRight: '깜빡이를 먼저 켜고, 거울과 옆을 확인한 뒤 오른쪽 차로로 한 칸씩 옮깁니다.',
};

export function howOf(type: number, side: 'left' | 'right' | 'none'): How {
  const kind = kindOf(type, side);
  return kind ? { kind, text: HOW[kind] } : { kind: '', text: '' };
}

function kindOf(type: number, side: 'left' | 'right' | 'none'): keyof typeof HOW | null {
  if (type === 3 || type === 23) return 'uturn';
  if (roundaboutClockOf(type) !== null) return 'roundabout';
  if ([10, 11, 12, 45, 46, 47, 49].includes(type)) return 'merge';
  if ([7, 8, 9, 42, 43, 44].includes(type)) return 'exit';
  if (type === 1) return 'left';
  if (type === 2) return 'right';
  if (type === 14 || type === 15) return 'ramp';
  if (type === 16 || type === 17) return 'beside';
  if (side === 'left') return 'toLeft';
  if (side === 'right') return 'toRight';
  return null;
}
