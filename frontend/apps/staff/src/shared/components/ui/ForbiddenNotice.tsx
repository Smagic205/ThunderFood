import { ForbiddenNoticeToast } from '@thunderfood/ui';
import { useForbiddenNoticeStore } from '@/shared/stores/forbiddenNoticeStore';

export const ForbiddenNotice = () => {
  const { notice, dismiss } = useForbiddenNoticeStore();
  return <ForbiddenNoticeToast notice={notice} onDismiss={dismiss} tone="light" />;
};
