import { FormSkeleton, PageSkeleton } from '@/components/skeletons';

export default function Loading() {
  return (
    <PageSkeleton narrow>
      <FormSkeleton fields={8} />
    </PageSkeleton>
  );
}
