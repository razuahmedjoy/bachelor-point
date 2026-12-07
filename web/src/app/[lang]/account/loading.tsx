import { FormSkeleton, PageSkeleton } from '@/components/skeletons';

export default function Loading() {
  return (
    <PageSkeleton narrow>
      <FormSkeleton fields={4} />
    </PageSkeleton>
  );
}
