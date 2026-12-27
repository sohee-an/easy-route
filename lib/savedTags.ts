import { MVP_TAGS } from './prefs';
import { createSavedSet } from './savedSet';

/** 어려워하는 것은 사람마다 다르고 잘 안 바뀐다. 한 번 고르면 다음 검색에도 그대로 쓴다. */
const saved = createSavedSet('easy-route:avoid', MVP_TAGS);

export const toggleSavedTag = saved.toggle;
export const useSavedTags = saved.useSaved;
