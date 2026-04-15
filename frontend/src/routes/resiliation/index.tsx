import { createFileRoute } from '@tanstack/react-router';
import { ComplaintsManager } from '@/features/complaints/components/complaints-manager';

export const Route = createFileRoute('/resiliation/')({
  component: ComplaintsManager,
});
