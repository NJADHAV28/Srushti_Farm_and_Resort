import { legalMetadata } from '@/components/legal/LegalPage';
import { LegalRoute } from '../legal-content';

type Props = { params: Promise<{ lang: string }> };

export const generateMetadata = ({ params }: Props) => legalMetadata('terms', params);

export default function Page({ params }: Props) {
  return <LegalRoute kind="terms" params={params} />;
}
