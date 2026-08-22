/** 조사 처리. 태그 이름을 미리 알 수 없는 경우가 생기므로 받침으로 판정한다. */
const hasFinalConsonant = (word: string): boolean => {
  const last = word.trim().at(-1);
  if (!last) return false;
  const code = last.charCodeAt(0);
  // 한글 음절이 아니면 받침이 있는 쪽으로 본다
  if (code < 0xac00 || code > 0xd7a3) return true;
  return (code - 0xac00) % 28 !== 0;
};

/** 이/가 */
export const subject = (word: string) => (hasFinalConsonant(word) ? '이' : '가');

/** 은/는 */
export const topic = (word: string) => (hasFinalConsonant(word) ? '은' : '는');

/** 을/를 */
export const object = (word: string) => (hasFinalConsonant(word) ? '을' : '를');
